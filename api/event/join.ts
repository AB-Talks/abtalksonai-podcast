// GET /api/event/join: the screen on /event. The Zoom link is sent only to a registered visitor.
import {db,json} from '../../server/studio.js';
import {passFrom} from '../../server/event-pass.js';
import {EVENT,eventOver} from '../../src/event-rules.js';

export async function GET(request:Request){
  if(eventOver())return json({state:'over'});
  const id=passFrom(request);
  if(!id)return json({state:'register'});
  try{
    const sql=db();
    const [row]=await sql`select status from event_registrations where id=${id} and event=${EVENT.id}`;
    if(row?.status!=='registered')return json({state:'register'});
    const [settings]=await sql`select join_url from event_settings where event=${EVENT.id}`;
    return json(settings?.join_url?{state:'join',url:settings.join_url}:{state:'waiting'});
  }catch(e){
    console.error('event join failed',e);
    return json({error:'We could not check your registration.'},500);
  }
}
