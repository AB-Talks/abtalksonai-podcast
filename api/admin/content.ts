// Super admin only: the guests and Startups Fair cards on /event.
// GET: everything. PUT {kind, id?, ...fields}: add or change one. DELETE {kind, id}: remove one.
import {db,json} from '../../server/studio.js';
import {adminFrom,isSuperAdmin} from '../../server/admin.js';
import {guestFrom,startupFrom} from '../../src/event-content-rules.js';
import {EVENT} from '../../src/event-rules.js';

function superFrom(request:Request){
  const email=adminFrom(request);
  if(!email)return {refused:json({error:'Not signed in.'},401)};
  if(!isSuperAdmin(email))return {refused:json({error:'Only a super admin can change the event page.'},403)};
  return {email};
}
const bodyOf=async(request:Request)=>{try{return await request.json() as any}catch{return null}};

export async function GET(request:Request){
  const {refused}=superFrom(request);if(refused)return refused;
  const sql=db();
  const guests=await sql`select * from event_guests where event=${EVENT.id} order by position, name`;
  const startups=await sql`select * from event_startups where event=${EVENT.id} order by position, name`;
  return json({guests,startups});
}

export async function PUT(request:Request){
  const {email,refused}=superFrom(request);if(refused)return refused;
  const body=await bodyOf(request);
  if(body?.kind!=='guest'&&body?.kind!=='startup')return json({error:'Bad request.'},400);
  const checked=body.kind==='guest'?guestFrom(body):startupFrom(body);
  if('error' in checked)return json({error:checked.error},400);
  const x=checked.item,id=body.id?String(body.id):null,sql=db();
  let row:any;
  if(body.kind==='guest')[row]=id
    ?await sql`update event_guests set name=${x.name}, role=${x.role}, company=${x.company}, linkedin=${x.linkedin}, country=${x.country}, photo=${x.photo}, position=${x.position}, updated_by=${email}, updated_at=now() where id=${id} and event=${EVENT.id} returning id`
    :await sql`insert into event_guests (event, name, role, company, linkedin, country, photo, position, updated_by) values (${EVENT.id}, ${x.name}, ${x.role}, ${x.company}, ${x.linkedin}, ${x.country}, ${x.photo}, ${x.position}, ${email}) returning id`;
  else [row]=id
    ?await sql`update event_startups set name=${x.name}, domain=${x.domain}, description=${x.description}, video=${x.video}, position=${x.position}, updated_by=${email}, updated_at=now() where id=${id} and event=${EVENT.id} returning id`
    :await sql`insert into event_startups (event, name, domain, description, video, position, updated_by) values (${EVENT.id}, ${x.name}, ${x.domain}, ${x.description}, ${x.video}, ${x.position}, ${email}) returning id`;
  console.log('super admin saved',body.kind,row?.id,email);
  return row?json({id:row.id}):json({error:'Not found.'},404);
}

export async function DELETE(request:Request){
  const {email,refused}=superFrom(request);if(refused)return refused;
  const body=await bodyOf(request),id=String(body?.id??''),sql=db();
  if(!id||(body.kind!=='guest'&&body.kind!=='startup'))return json({error:'Bad request.'},400);
  if(body.kind==='guest')await sql`delete from event_guests where id=${id} and event=${EVENT.id}`;
  else await sql`delete from event_startups where id=${id} and event=${EVENT.id}`;
  console.log('super admin removed',body.kind,id,email);
  return json({ok:true});
}
