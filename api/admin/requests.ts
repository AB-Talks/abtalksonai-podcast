// GET /api/admin/requests  and  PATCH {id, status?, admin_note?}: Studio booking requests.
import {db,json} from '../../server/studio.js';
import {adminFrom} from '../../server/admin.js';

const STATUSES=['new','contacted','confirmed','declined'];

export async function GET(request:Request){
  if(!adminFrom(request))return json({error:'Not signed in.'},401);
  const sql=db();
  const rows=await sql`select * from studio_requests order by created_at desc limit 500`;
  const [stats]=await sql`select count(*) filter (where status='new')::int new_count, count(*)::int total from studio_requests`;
  return json({requests:rows,stats});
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
  if(body.status!==undefined)await sql`update studio_requests set status=${body.status}, updated_at=now() where id=${id}`;
  if(body.admin_note!==undefined){
    const note=String(body.admin_note??'').slice(0,2000);
    await sql`update studio_requests set admin_note=${note||null}, updated_at=now() where id=${id}`;
  }
  const [row]=await sql`select * from studio_requests where id=${id}`;
  console.log('admin studio request update',admin,id,body.status??'');
  return row?json({request:row}):json({error:'Not found.'},404);
}
