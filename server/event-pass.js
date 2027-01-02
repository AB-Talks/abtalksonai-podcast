// Who may join from /event: registering leaves a signed pass in an HttpOnly cookie, and
// api/event/join.ts gives the Zoom link only to a pass whose registration is still active.
import {createHmac} from 'node:crypto';
import {cookieValue,sameHash} from './admin.js';
import {EVENT} from '../src/event-rules.js';

const COOKIE='abt_event';
function sign(id){
  const s=process.env.ADMIN_SESSION_SECRET;
  if(!s||s.length<32)throw new Error('ADMIN_SESSION_SECRET must be set (32+ characters)');
  // the prefix keeps a pass from ever passing as an admin session, which uses the same secret
  return createHmac('sha256',s).update(`event-pass|${EVENT.id}|${id}`).digest('base64url');
}
/** Set-Cookie value; it lasts until the event ends. */
export function passCookie(id,now=Date.now()){
  const age=Math.max(0,Math.floor((Date.parse(EVENT.ends_at)-now)/1000));
  return `${COOKIE}=${id}.${sign(id)}; Path=/api/event; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
}
/** The registration id in the request's pass, or null. */
export function passFrom(request){
  try{
    const [id,sig]=String(cookieValue(request,COOKIE)??'').split('.');
    return id&&sig&&sameHash(sign(id),sig)?id:null;
  }catch{return null}
}
