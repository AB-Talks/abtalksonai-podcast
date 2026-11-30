// GET /api/admin/bookings?view=upcoming|past|all  and  PATCH {id, status?, admin_note?}
import {db,json} from '../../server/studio.js';
import {adminFrom} from '../../server/admin.js';

const LIVE=['paid','conflict','created'];
const SETTABLE=['paid','cancelled','refunded'];

export async function GET(request:Request){
  if(!adminFrom(request))return json({error:'Not signed in.'},401);
  const view=new URL(request.url).searchParams.get('view')||'upcoming';
  const sql=db();
  await sql`update studio_bookings set status='expired', updated_at=now()
    where status='created' and created_at < now() - interval '15 minutes'`;
  const rows=view==='past'
    ? await sql`select * from studio_bookings where ends_at <= now() and status in ('paid','conflict','cancelled','refunded') order by starts_at desc limit 500`
    : view==='all'
    ? await sql`select * from studio_bookings order by created_at desc limit 500`
    : await sql`select * from studio_bookings where ends_at > now() and status = any(${LIVE}) order by starts_at limit 500`;
  const [stats]=await sql`select
      count(*) filter (where status='paid' and not is_test and ends_at > now())::int upcoming,
      coalesce(sum(amount_inr) filter (where status='paid' and not is_test
        and starts_at >= date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'),0)::int month_revenue,
      count(*) filter (where status='conflict' and not is_test)::int needs_refund
    from studio_bookings`;
  return json({bookings:rows,stats});
}

export async function PATCH(request:Request){
  const admin=adminFrom(request);
  if(!admin)return json({error:'Not signed in.'},401);
  let body:any;
  try{body=await request.json()}catch{return json({error:'Bad request.'},400)}
  const id=String(body?.id??'');
  if(!/^[0-9a-f-]{36}$/.test(id))return json({error:'Bad id.'},400);
  const sql=db();
  try{
    if(body.status!==undefined){
      if(!SETTABLE.includes(body.status))return json({error:'Status can be paid, cancelled or refunded.'},400);
      // Only paid-type bookings change status here; holds and abandoned checkouts are left alone.
      const r=await sql`update studio_bookings set status=${body.status}, updated_at=now()
        where id=${id} and status in ('paid','conflict','cancelled','refunded') returning id`;
      if(!r.length)return json({error:'This booking cannot change status.'},409);
    }
    if(body.admin_note!==undefined){
      const note=String(body.admin_note??'').slice(0,2000);
      await sql`update studio_bookings set admin_note=${note||null}, updated_at=now() where id=${id}`;
    }
    const [b]=await sql`select * from studio_bookings where id=${id}`;
    console.log('admin booking update',admin,id,body.status??'',body.admin_note!==undefined?'note':'');
    return json({booking:b});
  }catch(e:any){
    if(e?.code==='23P01')return json({error:'Another booking already holds that time, so this one cannot be marked paid.'},409);
    console.error('admin booking update failed',e);
    return json({error:'Could not save.'},500);
  }
}
