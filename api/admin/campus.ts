// GET /api/admin/campus  and  PATCH {id, status?, admin_note?}: campus workshop enquiries.
import {db,json} from '../../server/studio.js';
import {adminFrom} from '../../server/admin.js';

const COLS='id, name, institute, dial, phone, to_char(preferred_date, \'YYYY-MM-DD\') preferred_date, mode, status, admin_note, team_alert_sent_at, created_at, updated_at';
const STATUSES=['new','contacted','scheduled','done','declined'];

export async function GET(request:Request){
  if(!adminFrom(request))return json({error:'Not signed in.'},401);
  const sql=db();
  const rows=await sql.query(`select ${COLS} from campus_enquiries order by created_at desc limit 500`);
  const [stats]=await sql`select count(*) filter (where status='new')::int new_count, count(*)::int total from campus_enquiries`;
  return json({enquiries:rows,stats});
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
  if(body.status!==undefined)await sql`update campus_enquiries set status=${body.status}, updated_at=now() where id=${id}`;
  if(body.admin_note!==undefined){
    const note=String(body.admin_note??'').slice(0,2000);
    await sql`update campus_enquiries set admin_note=${note||null}, updated_at=now() where id=${id}`;
  }
  const [row]=await sql.query(`select ${COLS} from campus_enquiries where id=$1`,[id]);
  console.log('admin campus update',admin,id,body.status??'');
  return row?json({enquiry:row}):json({error:'Not found.'},404);
}
