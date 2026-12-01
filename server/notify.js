// Sends each automatic email once. A *_sent_at column is claimed before sending and released if
// sending fails, so the next webhook, verify call or daily job tries again. ABT-Mailer also drops repeats.
import {waitUntil} from '@vercel/functions';
import {sendMail,mailReady,teamEmails,bookingConfirmedMail,teamBookingMail,bookingReminderMail,guestThanksMail,teamGuestMail,teamCampusMail,teamJoinMail,studioRequestMail,teamStudioRequestMail} from './mail.js';

const COLUMNS={
  studio_bookings:['confirmation_sent_at','team_alert_sent_at','reminder_sent_at'],
  guest_suggestions:['thanks_sent_at','team_alert_sent_at'],
  campus_enquiries:['team_alert_sent_at'],
  join_requests:['team_alert_sent_at'],
  studio_requests:['thanks_sent_at','team_alert_sent_at']
};

async function sendOnce(sql,table,column,id,mails){
  if(!COLUMNS[table]?.includes(column))throw new Error('unknown mail column');
  if(!mailReady()||!mails.length)return false;
  const claimed=await sql.query(`update ${table} set ${column}=now() where id=$1 and ${column} is null returning id`,[id]);
  if(!claimed.length)return false;
  const ok=(await Promise.all(mails.map(sendMail))).every(Boolean);
  if(!ok)await sql.query(`update ${table} set ${column}=null where id=$1`,[id]);
  return ok;
}

/** After a booking is paid: the customer's confirmation and the team alert. */
export async function notifyBookingPaid(sql,b){
  if(!b)return;
  if(b.status==='paid')await sendOnce(sql,'studio_bookings','confirmation_sent_at',b.id,[bookingConfirmedMail(b)]);
  if(b.status==='paid'||b.status==='conflict')
    await sendOnce(sql,'studio_bookings','team_alert_sent_at',b.id,teamEmails().map(to=>teamBookingMail(b,to)));
}

export async function notifyBookingReminder(sql,b){
  return sendOnce(sql,'studio_bookings','reminder_sent_at',b.id,[bookingReminderMail(b)]);
}

/** After a guest suggestion: thanks to the person who suggested, and the team alert. */
export async function notifyGuest(sql,g){
  await sendOnce(sql,'guest_suggestions','thanks_sent_at',g.id,[guestThanksMail(g)]);
  await sendOnce(sql,'guest_suggestions','team_alert_sent_at',g.id,teamEmails().map(to=>teamGuestMail(g,to)));
}

/** A campus workshop enquiry: the team alert. The form asks for no email, so there is no thank-you mail. */
export async function notifyCampus(sql,c){
  await sendOnce(sql,'campus_enquiries','team_alert_sent_at',c.id,teamEmails().map(to=>teamCampusMail(c,to)));
}

/** A Join Us request: the team alert. The form asks for no email, so there is no thank-you mail. */
export async function notifyJoin(sql,j){
  await sendOnce(sql,'join_requests','team_alert_sent_at',j.id,teamEmails().map(to=>teamJoinMail(j,to)));
}

/** A Studio booking request: "we will reach out" to the customer, and the team alert. */
export async function notifyStudioRequest(sql,r){
  await sendOnce(sql,'studio_requests','thanks_sent_at',r.id,[studioRequestMail(r)]);
  await sendOnce(sql,'studio_requests','team_alert_sent_at',r.id,teamEmails().map(to=>teamStudioRequestMail(r,to)));
}

/** Runs notify work after the response without letting a mail problem reach the customer. */
export function later(promise){
  const safe=Promise.resolve(promise).catch(e=>console.error('notify failed',e));
  try{waitUntil(safe)}catch{ /* outside Vercel the promise still runs */ }
  return safe;
}
