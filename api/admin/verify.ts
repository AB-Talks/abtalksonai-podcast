// POST /api/admin/verify {email, code}: checks the emailed code and starts a 7-day session.
import {db,json} from '../../server/studio.js';
import {MAX_ATTEMPTS,hashCode,isAdminEmail,sameHash,sessionCookie,sessionToken} from '../../server/admin.js';

export async function POST(request:Request){
  let body:any;
  try{body=await request.json()}catch{return json({error:'Bad request.'},400)}
  const email=String(body?.email??'').trim().toLowerCase();
  const code=String(body?.code??'').replace(/\D/g,'');
  const wrong=json({error:'That code is wrong or has expired. Ask for a new one.'},400);
  if(code.length!==6||!isAdminEmail(email))return wrong;
  try{
    const sql=db();
    const [row]=await sql`select id, code_hash, attempts from admin_login_codes
      where email=${email} and used_at is null and expires_at > now() order by created_at desc limit 1`;
    if(!row||row.attempts>=MAX_ATTEMPTS)return wrong;
    if(!sameHash(hashCode(email,code),row.code_hash)){
      await sql`update admin_login_codes set attempts=attempts+1 where id=${row.id}`;
      return wrong;
    }
    const used=await sql`update admin_login_codes set used_at=now() where id=${row.id} and used_at is null returning id`;
    if(!used.length)return wrong;
    const res=json({ok:true,email});
    res.headers.set('Set-Cookie',sessionCookie(sessionToken(email)));
    return res;
  }catch(e){
    console.error('admin verify failed',e);
    return json({error:'Something went wrong. Try again.'},500);
  }
}
