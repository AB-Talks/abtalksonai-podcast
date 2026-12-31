// GET /api/cron/daily, run by Vercel Cron at 6 PM India time (vercel.json):
// reminders for tomorrow's sessions, the event's reminder and join link, and any booking, guest, campus or Join Us email that failed earlier.
import {db,json,indiaDate} from '../../server/studio.js';
import {dailyEvent,notifyBookingPaid,notifyBookingReminder,notifyCampus,notifyGuest,notifyJoin,notifyStudioRequest} from '../../server/notify.js';
import {EVENT} from '../../src/event-rules.js';

export async function GET(request:Request){
  const secret=process.env.CRON_SECRET;
  if(!secret||request.headers.get('authorization')!==`Bearer ${secret}`)return json({error:'Unauthorized'},401);
  const sql=db();
  const tomorrow=new Date(Date.now()+864e5);
  const from=new Date(`${indiaDate(tomorrow)}T00:00:00+05:30`),to=new Date(from.getTime()+864e5);
  const done={reminders:0,bookings:0,guests:0,campus:0,join:0,requests:0};

  const due=await sql`select * from studio_bookings where status='paid' and reminder_sent_at is null
    and starts_at >= ${from.toISOString()} and starts_at < ${to.toISOString()}`;
  for(const b of due)if(await notifyBookingReminder(sql,b))done.reminders++;

  const unsent=await sql`select * from studio_bookings where status in ('paid','conflict')
    and (team_alert_sent_at is null or (status='paid' and confirmation_sent_at is null))
    and updated_at > now() - interval '3 days'`;
  for(const b of unsent){await notifyBookingPaid(sql,b);done.bookings++}

  const guests=await sql`select * from guest_suggestions where (thanks_sent_at is null or team_alert_sent_at is null)
    and created_at > now() - interval '3 days'`;
  for(const g of guests){await notifyGuest(sql,g);done.guests++}

  const campus=await sql`select * from campus_enquiries where team_alert_sent_at is null and created_at > now() - interval '3 days'`;
  for(const c of campus){await notifyCampus(sql,c);done.campus++}

  const joins=await sql`select * from join_requests where team_alert_sent_at is null and created_at > now() - interval '3 days'`;
  for(const j of joins){await notifyJoin(sql,j);done.join++}

  const requests=await sql`select * from studio_requests where (thanks_sent_at is null or team_alert_sent_at is null)
    and created_at > now() - interval '3 days'`;
  for(const r of requests){await notifyStudioRequest(sql,r);done.requests++}

  // Last, and on its own: a problem here must not stop the Studio reminders above.
  let event:any=null;
  try{event=await dailyEvent(sql,indiaDate(),indiaDate(tomorrow),indiaDate(new Date(EVENT.starts_at)))}catch(e){console.error('event emails failed',e)}

  return json({ok:true,...done,event});
}
