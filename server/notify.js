// Sends each automatic email once. A *_sent_at column is claimed before sending and released if
// sending fails, so the next webhook, verify call or daily job tries again. ABT-Mailer also drops repeats.
import {waitUntil} from '@vercel/functions';
import {sendMail,mailReady,teamEmails,bookingConfirmedMail,teamBookingMail,bookingReminderMail,guestThanksMail,teamGuestMail,teamCampusMail,teamJoinMail,studioRequestMail,teamStudioRequestMail,eventConfirmedMail,eventReminderMail,eventJoinMail,teamLinkMissingMail} from './mail.js';
import {EVENT} from '../src/event-rules.js';

const COLUMNS={
  studio_bookings:['confirmation_sent_at','team_alert_sent_at','reminder_sent_at'],
  guest_suggestions:['thanks_sent_at','team_alert_sent_at'],
  campus_enquiries:['team_alert_sent_at'],
  join_requests:['team_alert_sent_at'],
  studio_requests:['thanks_sent_at','team_alert_sent_at'],
  event_registrations:['confirmation_sent_at','reminder_sent_at','join_sent_at']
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

/** An event registration: the confirmation, with the Zoom link when it is already saved. No team alert; the admin lists them. */
export async function notifyRegistration(sql,r,joinUrl){
  return sendOnce(sql,'event_registrations','confirmation_sent_at',r.id,[eventConfirmedMail(r,joinUrl)]);
}

/** Sends one email per row, ten at a time, and stops before the function's time runs out. */
async function sendMany(sql,rows,column,mail){
  const until=Date.now()+200_000;let sent=0,i=0;
  for(;i<rows.length&&Date.now()<until;i+=10)
    sent+=(await Promise.all(rows.slice(i,i+10).map(r=>sendOnce(sql,'event_registrations',column,r.id,[mail(r)])))).filter(Boolean).length;
  return {sent,left:rows.length-sent};
}
const waiting=(sql,column)=>sql.query(`select * from event_registrations where event=$1 and status='registered' and ${column} is null order by created_at`,[EVENT.id]);

/** On the day: the join link to everyone registered who has not had it. */
export async function sendJoinLinks(sql,joinUrl){
  return sendMany(sql,await waiting(sql,'join_sent_at'),'join_sent_at',r=>eventJoinMail(r,joinUrl));
}

/** The daily job's part: failed confirmations, the reminder the day before, and the link on the day (6 PM India time). */
export async function dailyEvent(sql,today,tomorrow,eventDay){
  const done={confirmations:0,reminders:0,links:0};
  if(today>eventDay)return done;
  const [s]=await sql`select join_url from event_settings where event=${EVENT.id}`;
  const link=s?.join_url||null;
  done.confirmations=(await sendMany(sql,await waiting(sql,'confirmation_sent_at'),'confirmation_sent_at',r=>eventConfirmedMail(r,link))).sent;
  if(today!==eventDay&&tomorrow!==eventDay)return done;
  if(!link){
    const [{n}]=await sql`select count(*)::int n from event_registrations where event=${EVENT.id} and status='registered'`;
    if(n)await Promise.all(teamEmails().map(to=>sendMail(teamLinkMissingMail(n,today,to))));
  }
  if(tomorrow===eventDay)done.reminders=(await sendMany(sql,await waiting(sql,'reminder_sent_at'),'reminder_sent_at',r=>eventReminderMail(r,link))).sent;
  else if(link)done.links=(await sendJoinLinks(sql,link)).sent;
  return done;
}

/** Runs notify work after the response without letting a mail problem reach the customer. */
export function later(promise){
  const safe=Promise.resolve(promise).catch(e=>console.error('notify failed',e));
  try{waitUntil(safe)}catch{ /* outside Vercel the promise still runs */ }
  return safe;
}
