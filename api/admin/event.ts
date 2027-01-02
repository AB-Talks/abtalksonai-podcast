// GET /api/admin/event: registrations, counts and the event's settings.
// PATCH {id, status?, admin_note?}: one registration.  PUT {open, join_url}: settings.
// POST: email the join link now to everyone who has not had it, on the day of the event.
import {db,json,indiaDate} from '../../server/studio.js';
import {adminFrom,isSuperAdmin,superAdminEmails} from '../../server/admin.js';
import {sendJoinLinks} from '../../server/notify.js';
import {EVENT,eventOver,joinUrlFrom} from '../../src/event-rules.js';

const STATUSES=['registered','cancelled'];
const settingsOf=async(sql:any)=>(await sql`select open, join_url, updated_by, updated_at from event_settings where event=${EVENT.id}`)[0]??{open:true,join_url:null};
const today=()=>indiaDate()===indiaDate(new Date(EVENT.starts_at))&&!eventOver();

export async function GET(request:Request){
  if(!adminFrom(request))return json({error:'Not signed in.'},401);
  const sql=db();
  const rows=await sql`select * from event_registrations where event=${EVENT.id} order by created_at desc limit 5000`;
  const [stats]=await sql`select count(*) filter (where status='registered')::int registered,
    count(*) filter (where status='registered' and created_at > now() - interval '1 day')::int last_day,
    count(*) filter (where status='registered' and join_sent_at is not null)::int link_sent,
    count(*) filter (where status='registered' and confirmation_sent_at is null)::int unconfirmed
    from event_registrations where event=${EVENT.id}`;
  return json({event:EVENT,registrations:rows,stats,settings:await settingsOf(sql),can_send:today()});
}

export async function PATCH(request:Request){
  const admin=adminFrom(request);
  if(!admin)return json({error:'Not signed in.'},401);
  let body:any;
  try{body=await request.json()}catch{return json({error:'Bad request.'},400)}
  const id=String(body?.id??'');
  if(!/^[0-9a-f-]{36}$/.test(id))return json({error:'Bad id.'},400);
  if(body.status!==undefined&&!STATUSES.includes(body.status))return json({error:'Unknown status.'},400);
  const sql=db();
  if(body.status!==undefined)await sql`update event_registrations set status=${body.status}, updated_at=now() where id=${id}`;
  if(body.admin_note!==undefined){
    const note=String(body.admin_note??'').slice(0,2000);
    await sql`update event_registrations set admin_note=${note||null}, updated_at=now() where id=${id}`;
  }
  const [row]=await sql`select * from event_registrations where id=${id}`;
  console.log('admin event registration update',admin,id,body.status??'');
  return row?json({registration:row}):json({error:'Not found.'},404);
}

export async function PUT(request:Request){
  const admin=adminFrom(request);
  if(!admin)return json({error:'Not signed in.'},401);
  let body:any;
  try{body=await request.json()}catch{return json({error:'Bad request.'},400)}
  const link=joinUrlFrom(body?.join_url);
  if('error' in link)return json({error:link.error},400);
  if(typeof body.open!=='boolean')return json({error:'Bad request.'},400);
  const sql=db();
  const before=await settingsOf(sql);
  // Once super admins are named, only they may change the Zoom link. Others can still open or close registration.
  if((before.join_url??null)!==link.url&&superAdminEmails().length&&!isSuperAdmin(admin))return json({error:'Only a super admin can change the Zoom link.'},403);
  await sql`insert into event_settings (event, open, join_url, updated_by) values (${EVENT.id}, ${body.open}, ${link.url}, ${admin})
    on conflict (event) do update set open=excluded.open, join_url=excluded.join_url, updated_by=excluded.updated_by, updated_at=now()`;
  // A changed link has to reach the people who already got the old one.
  if(before.join_url&&before.join_url!==link.url)await sql`update event_registrations set join_sent_at=null where event=${EVENT.id}`;
  console.log('admin event settings',admin,body.open);
  return json({settings:await settingsOf(sql)});
}

export async function POST(request:Request){
  const admin=adminFrom(request);
  if(!admin)return json({error:'Not signed in.'},401);
  if(!today())return json({error:'The link can be emailed on the day of the event.'},400);
  const sql=db();
  const {join_url}=await settingsOf(sql);
  if(!join_url)return json({error:'Save the Zoom link first.'},400);
  const done=await sendJoinLinks(sql,join_url);
  console.log('admin event link sent',admin,done);
  return json(done);
}
