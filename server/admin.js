// Sign-in for /admin: people listed in ADMIN_EMAILS get a 6-digit code by email,
// then a signed cookie that lasts 7 days.
import {createHash,createHmac,randomInt,timingSafeEqual} from 'node:crypto';

const COOKIE='abt_admin';
const SESSION_DAYS=7;
export const CODE_MINUTES=10;
export const MAX_ATTEMPTS=5;

export function adminEmails(env=process.env){
  return (env.ADMIN_EMAILS||'').split(',').map(e=>e.trim().toLowerCase()).filter(Boolean);
}
/** Super admins (SUPER_ADMIN_EMAILS, each also listed in ADMIN_EMAILS) edit the event page and the Zoom link. */
export function superAdminEmails(env=process.env){
  return (env.SUPER_ADMIN_EMAILS||'').split(',').map(e=>e.trim().toLowerCase()).filter(Boolean);
}
export function isSuperAdmin(email,env=process.env){
  return superAdminEmails(env).includes(String(email).trim().toLowerCase());
}
export function isAdminEmail(email,env=process.env){
  return adminEmails(env).includes(String(email??'').trim().toLowerCase());
}
function secret(){
  const s=process.env.ADMIN_SESSION_SECRET;
  if(!s||s.length<32)throw new Error('ADMIN_SESSION_SECRET must be set (32+ characters)');
  return s;
}

export function newCode(){return String(randomInt(0,1000000)).padStart(6,'0')}
export function hashCode(email,code){
  return createHash('sha256').update(`${secret()}|${String(email).toLowerCase()}|${code}`).digest('hex');
}
export function sameHash(a,b){
  const x=Buffer.from(String(a)),y=Buffer.from(String(b));
  return x.length===y.length&&timingSafeEqual(x,y);
}

function sign(payload){return createHmac('sha256',secret()).update(payload).digest('base64url')}

export function sessionToken(email,now=Date.now()){
  const payload=Buffer.from(JSON.stringify({e:email,x:now+SESSION_DAYS*864e5})).toString('base64url');
  return `${payload}.${sign(payload)}`;
}
/** The signed-in admin's email, or null. Someone removed from ADMIN_EMAILS loses access at once. */
export function readSession(token,now=Date.now()){
  if(typeof token!=='string'||!token.includes('.'))return null;
  const [payload,sig]=token.split('.');
  if(!sameHash(sign(payload),sig))return null;
  try{
    const {e,x}=JSON.parse(Buffer.from(payload,'base64url').toString());
    return x>now&&isAdminEmail(e)?e:null;
  }catch{return null}
}

export function cookieValue(request,name=COOKIE){
  const raw=request.headers.get('cookie')||'';
  for(const part of raw.split(';')){const [k,...v]=part.trim().split('=');if(k===name)return v.join('=')}
  return null;
}
export function adminFrom(request){
  try{return readSession(cookieValue(request))}catch{return null}
}
export function sessionCookie(token){
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS*86400}`;
}
export function clearCookie(){return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`}
