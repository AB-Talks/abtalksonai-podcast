// POST /api/guest/suggest: the "Who should we talk to?" form. Saved for the admin, then two emails.
import {db,json} from '../../server/studio.js';
import {later,notifyGuest} from '../../server/notify.js';

const clean=(v:unknown,max:number)=>String(v??'').trim().replace(/[ \t]+/g,' ').slice(0,max);

export async function POST(request:Request){
  let body:any;
  try{body=await request.json()}catch{return json({error:'Bad request.'},400)}
  if(body?.website)return json({ok:true}); // filled only by bots
  const name=clean(body?.name,100),guest=clean(body?.guest,100),reason=clean(body?.reason,2000);
  const email=clean(body?.email,120).toLowerCase();
  if(name.length<2)return json({error:'Enter your name.'},400);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:'Enter a valid email.'},400);
  if(guest.length<2)return json({error:'Enter the guest’s name.'},400);
  if(reason.length<10)return json({error:'Tell us a little about why (a sentence or two).'},400);
  try{
    const sql=db();
    const recent=await sql`select id from guest_suggestions
      where email=${email} and lower(guest)=lower(${guest}) and created_at > now() - interval '1 day' limit 1`;
    if(recent.length)return json({ok:true});
    const [g]=await sql`insert into guest_suggestions (name, email, guest, reason)
      values (${name}, ${email}, ${guest}, ${reason}) returning *`;
    later(notifyGuest(sql,g));
    return json({ok:true});
  }catch(e){
    console.error('guest suggestion failed',e);
    return json({error:'Could not send right now. Please email team@abtalks.in.'},500);
  }
}
