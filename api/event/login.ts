// POST {email, password}: a registered person logs in and gets the pass that api/event/join.ts asks for.
import {db,json} from '../../server/studio.js';
import {passCookie} from '../../server/event-pass.js';
import {passwordMatches} from '../../server/event-password.js';
import {EVENT,eventOver} from '../../src/event-rules.js';

const WRONG='That email and password do not match.'; // the same for an unknown email

export async function POST(request:Request){
  const origin=request.headers.get('origin'),host=request.headers.get('x-forwarded-host')||request.headers.get('host')||'';
  if(origin){let same=false;try{same=new URL(origin).host===host}catch{}if(!same)return json({ok:false,error:'Not allowed'},403)}
  let body:any;
  try{body=JSON.parse((await request.text()).slice(0,1000))}catch{return json({ok:false,error:'Bad request.'},400)}
  const email=String(body?.email??'').trim().toLowerCase(),password=String(body?.password??'');
  if(!email||!password||password.length>200)return json({ok:false,error:WRONG},401);
  if(eventOver())return json({ok:false,error:'This event has ended.'},409);
  try{
    const sql=db();
    const [row]=await sql`select id, status, password_hash, locked_until from event_registrations where event=${EVENT.id} and lower(email)=${email}`;
    if(row?.locked_until&&Date.parse(row.locked_until)>Date.now())return json({ok:false,error:'Too many wrong tries. Please wait 15 minutes.'},429);
    if(row?.status!=='registered'||!passwordMatches(password,row.password_hash)){
      // five wrong tries lock the account for 15 minutes
      if(row)await sql`update event_registrations set login_failures=case when login_failures>=4 then 0 else login_failures+1 end,
        locked_until=case when login_failures>=4 then now()+interval '15 minutes' else null end where id=${row.id}`;
      return json({ok:false,error:WRONG},401);
    }
    await sql`update event_registrations set login_failures=0, locked_until=null where id=${row.id}`;
    const res=json({ok:true});
    res.headers.append('Set-Cookie',passCookie(row.id));
    return res;
  }catch(e){
    console.error('event login failed',e);
    return json({ok:false,error:'We could not log you in.'},500);
  }
}
