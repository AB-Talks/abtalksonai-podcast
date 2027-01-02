// GET /api/event/register: whether registration is open.
// POST: the /event form. Saved in event_registrations, then the confirmation email.
import {db,json} from '../../server/studio.js';
import {later,notifyRegistration} from '../../server/notify.js';
import {passCookie} from '../../server/event-pass.js';
import {hashPassword,passwordMatches} from '../../server/event-password.js';
import {EVENT,eventOver,normaliseRegistration,passwordError,validateRegistration} from '../../src/event-rules.js';

function sameOrigin(request:Request){
  const origin=request.headers.get('origin');if(!origin)return true;
  const host=request.headers.get('x-forwarded-host')||request.headers.get('host')||'';
  try{return new URL(origin).host===host}catch{return false}
}
const isOpen=(settings:any)=>!eventOver()&&settings?.open!==false;

export async function GET(){
  try{
    const sql=db();
    const [settings]=await sql`select open from event_settings where event=${EVENT.id}`;
    return json({open:isOpen(settings)});
  }catch(e){
    console.error('event state failed',e);
    return json({open:!eventOver()}); // the POST still checks before saving
  }
}

export async function POST(request:Request){
  if(!sameOrigin(request))return json({ok:false,error:'Not allowed'},403);
  const raw=await request.text();
  if(raw.length>10_000)return json({ok:false,error:'Your details could not be read.'},400);
  let body:any;
  try{body=JSON.parse(raw)}catch{return json({ok:false,error:'Your details could not be read.'},400)}
  if(body?.website)return json({ok:false,error:'Your details could not be accepted.'},400); // filled only by bots

  const r=normaliseRegistration(body);
  const errors:Record<string,string>=validateRegistration(r);
  const password=String(body?.password??''),weak=passwordError(password);
  if(weak)errors.password=weak;
  if(Object.keys(errors).length)return json({ok:false,error:'Please check the highlighted fields.',errors},422);

  try{
    const sql=db();
    const [settings]=await sql`select open, join_url from event_settings where event=${EVENT.id}`;
    if(!isOpen(settings))return json({ok:false,closed:true,error:'Registration for this event is closed.'},409);
    // A second registration with the same email keeps the first one. The answer is the same either way,
    // so the form cannot be used to find out who has registered.
    const [row]=await sql`insert into event_registrations (event, name, email, dial, phone, category, organization, designation, country, password_hash)
      values (${EVENT.id}, ${r.name}, ${r.email}, ${r.dial}, ${r.phone}, ${r.category}, ${r.organization||null}, ${r.designation||null}, ${r.country||null}, ${hashPassword(password)})
      on conflict (event, lower(email)) do nothing returning *`;
    if(row)later(notifyRegistration(sql,row,settings?.join_url));
    // The pass that lets this browser join. Knowing an email is not enough for an existing registration:
    // it needs that registration's password, and its password is never replaced from this form.
    let pass='';
    try{
      const mine=row??(await sql`select id, status, password_hash from event_registrations where event=${EVENT.id} and lower(email)=${r.email}`)[0];
      if(mine?.status==='registered'&&(row||passwordMatches(password,mine.password_hash)))pass=passCookie(mine.id);
    }catch(e){console.error('event pass failed',e)} // saved all the same; they can log in
    const res=json({ok:true,signedIn:!!pass});
    if(pass)res.headers.append('Set-Cookie',pass);
    return res;
  }catch(err){
    console.error('event registration failed',err);
    return json({ok:false,error:'We could not save your registration.'},500);
  }
}
