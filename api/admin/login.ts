// POST /api/admin/login {email}: emails a 6-digit code to anyone in ADMIN_EMAILS.
// The reply is the same for every address, so it does not reveal who is an admin.
import {db,json} from '../../server/studio.js';
import {CODE_MINUTES,hashCode,isAdminEmail,newCode} from '../../server/admin.js';
import {adminCodeMail,mailReady,sendMail} from '../../server/mail.js';

export async function POST(request:Request){
  let body:any;
  try{body=await request.json()}catch{return json({error:'Bad request.'},400)}
  const email=String(body?.email??'').trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:'Enter a valid email.'},400);
  if(!mailReady())return json({error:'Email is not set up yet (ABT_MAILER_URL).'},503);
  if(!isAdminEmail(email))return json({ok:true});
  try{
    const sql=db();
    const [{n}]=await sql`select count(*)::int n from admin_login_codes where email=${email} and created_at > now() - interval '15 minutes'`;
    if(n>=3)return json({error:'Too many codes asked for. Wait 15 minutes and try again.'},429);
    const code=newCode();
    await sql`insert into admin_login_codes (email, code_hash, expires_at)
      values (${email}, ${hashCode(email,code)}, now() + make_interval(mins => ${CODE_MINUTES}))`;
    if(!await sendMail(adminCodeMail(email,code)))return json({error:'Could not send the code. Try again.'},502);
    return json({ok:true});
  }catch(e){
    console.error('admin login failed',e);
    return json({error:'Something went wrong. Try again.'},500);
  }
}
