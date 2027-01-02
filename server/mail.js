// Email through ABT-Mailer, the team's SES sender (github.com/manuVrtti/ABT-mailer).
// Contract: POST {ABT_MAILER_URL}/api/emails/transactional with our own subject, html and text,
// signed HMAC-SHA256 over `${timestamp}.${body}`. ABT-Mailer never sends the same eventId twice.
import {createHash,createHmac} from 'node:crypto';
import {EVENT} from '../src/event-rules.js';

export const STUDIO_ADDRESS='BigBets – Podcast Studio, Panchsheel Wellington, Crossings Republik, Ghaziabad, Uttar Pradesh 201016';
export const STUDIO_AREA='Crossings Republik, Ghaziabad';
export const STUDIO_MAP='https://www.google.com/maps/search/?api=1&query=BigBets+Podcast+Studio%2C+Panchsheel+Wellington%2C+Crossings+Republik%2C+Ghaziabad';
const mapLink=()=>`<a href="${STUDIO_MAP}" style="color:#8a6d3b">Open in Google Maps</a>`;
export const TEAM_REPLY_TO='team@abtalks.in';
/** Sender: team@abtalks.in unless MAIL_FROM_EMAIL says otherwise. Its domain must be verified in the mailer's SES. */
const from=()=>({email:process.env.MAIL_FROM_EMAIL||TEAM_REPLY_TO,name:process.env.MAIL_FROM_NAME||'ABTalks'});

/** Who gets team alerts: TEAM_ALERT_EMAILS (comma separated), or team@abtalks.in. */
export function teamEmails(env=process.env){
  const list=(env.TEAM_ALERT_EMAILS||TEAM_REPLY_TO).split(',').map(e=>e.trim().toLowerCase()).filter(Boolean);
  return [...new Set(list)];
}

export function mailReady(env=process.env){return !!env.ABT_MAILER_URL&&!!env.ABT_MAILER_HMAC_SECRET}

/**
 * Sends one email. Returns true when ABT-Mailer accepted it (or already had it).
 * @param {{kind:string,id:string,to:string,subject:string,html:string,text:string,essential?:boolean,sensitive?:boolean}} m
 */
export async function sendMail(m){
  const url=process.env.ABT_MAILER_URL,secret=process.env.ABT_MAILER_HMAC_SECRET;
  if(!url||!secret){console.warn('mail skipped, ABT-Mailer not configured:',m.kind);return false}
  const body=JSON.stringify({
    eventType:m.kind,eventId:m.id,recipient:{email:m.to},
    content:{subject:m.subject,html:m.html,text:m.text},
    category:m.essential?'TRANSACTIONAL_ESSENTIAL':'TRANSACTIONAL_NONESSENTIAL',
    ...(m.sensitive?{sensitive:true}:{}),
    overrides:{fromEmail:from().email,fromName:from().name,replyTo:TEAM_REPLY_TO}
  });
  const ts=Math.floor(Date.now()/1000).toString();
  const sig=createHmac('sha256',secret).update(`${ts}.${body}`).digest('hex');
  try{
    const res=await fetch(new URL('/api/emails/transactional',url),{method:'POST',body,signal:AbortSignal.timeout(10000),
      headers:{'Content-Type':'application/json','X-ABTalks-Timestamp':ts,'X-ABTalks-Signature':`v1=${sig}`}});
    const json=await res.json().catch(()=>null);
    if(res.ok&&(json?.status==='enqueued'||json?.status==='duplicate'))return true;
    console.error('mail not accepted',m.kind,res.status,json?.status??json?.error,json?.reason??'');
    return false;
  }catch(e){console.error('mail failed',m.kind,e);return false}
}

/* ---------- templates ---------- */

export function esc(s){
  return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
const ROOM={'set-1':'Set One, the table','set-2':'Set Two, the lounge','office':'Private office'};
const PKG={record:'Record',full:'Full Production',office:'Office day'};
const inr=n=>'₹'+Number(n).toLocaleString('en-IN');

/** "Tue, 1 Dec 2026, 5:00 PM to 6:00 PM" in India time. */
export function whenText(b){
  const o={timeZone:'Asia/Kolkata'};
  const day=new Date(b.starts_at).toLocaleDateString('en-IN',{...o,weekday:'short',day:'numeric',month:'short',year:'numeric'});
  const t=d=>new Date(d).toLocaleTimeString('en-IN',{...o,hour:'numeric',minute:'2-digit',hour12:true}).toUpperCase().replace(/\s+/g,' ');
  return `${day}, ${t(b.starts_at)} to ${t(b.ends_at)}`;
}

function layout(title,inner,{label='Studio',foot=`ABTalks Studio, ${STUDIO_AREA}`}={}){
  return `<!doctype html><html><body style="margin:0;background:#f4efe7;font-family:Arial,Helvetica,sans-serif;color:#1d1915">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4efe7;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e6dccb">
<tr><td style="background:#191513;padding:20px 28px;color:#efe8dc;font-size:18px;font-weight:bold;letter-spacing:.04em">AB TALKS <span style="color:#cdb68e;font-weight:normal;font-style:italic">${esc(label)}</span></td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font-size:22px;color:#191513">${esc(title)}</h1>
${inner}
</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #eee5d6;font-size:12px;color:#7a7065">${esc(foot)} · Questions: <a href="mailto:${TEAM_REPLY_TO}" style="color:#8a6d3b">${TEAM_REPLY_TO}</a></td></tr>
</table></td></tr></table></body></html>`;
}
const p=t=>`<p style="margin:0 0 14px;font-size:15px;line-height:1.6">${t}</p>`;
function rows(pairs){
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:6px 0 18px;border-collapse:collapse;font-size:14px">${
    pairs.map(([k,v])=>`<tr><td style="padding:8px 0;border-bottom:1px solid #f0e8da;color:#7a7065;width:38%">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #f0e8da">${esc(v)}</td></tr>`).join('')}</table>`;
}
const textRows=pairs=>pairs.map(([k,v])=>`${k}: ${v}`).join('\n');

function bookingPairs(b){
  return [['Package',PKG[b.package]??b.package],['Room',ROOM[b.resource]??b.resource],['When',whenText(b)],['Paid',inr(b.amount_inr)],['Booking ID',String(b.id).slice(0,8).toUpperCase()]];
}

export function bookingConfirmedMail(b){
  const first=String(b.name).split(' ')[0];
  const pairs=bookingPairs(b);
  return {
    kind:'studio.booking_confirmed',id:`studio-confirmed-${b.id}`,to:b.email,essential:true,
    subject:`You're booked: ABTalks Studio, ${whenText(b)}`,
    html:layout("You're booked",p(`Hi ${esc(first)}, thank you for booking the ABTalks Studio. Here are your details:`)+rows(pairs)+
      p(`<b>Where:</b> ${esc(STUDIO_ADDRESS)}. ${mapLink()}`)+
      p('Please arrive 10 minutes early so we can set up lights and sound. Bring anything you want on camera, and your guest if you have one.')+
      p(`Need to change something? Reply to this email or write to <a href="mailto:${TEAM_REPLY_TO}">${TEAM_REPLY_TO}</a>.`)),
    text:`Hi ${first}, thank you for booking the ABTalks Studio.\n\n${textRows(pairs)}\n\nWhere: ${STUDIO_ADDRESS}\nMap: ${STUDIO_MAP}\nPlease arrive 10 minutes early.\n\nQuestions: ${TEAM_REPLY_TO}`
  };
}

export function studioRequestMail(r){
  const first=String(r.name).split(' ')[0];
  const pairs=[['Package',PKG[r.package]??r.package],['Room',ROOM[r.resource]??r.resource],['Requested time',whenText(r)],['Price',inr(r.amount_inr)]];
  return {
    kind:'studio.request_received',id:`studio-request-${r.id}`,to:r.email,essential:true,
    subject:'We got your ABTalks Studio request',
    html:layout('Request received',p(`Hi ${esc(first)}, thank you for your interest in the ABTalks Studio. We have your request:`)+rows(pairs)+
      p('<b>Nothing is booked or charged yet.</b> Our team will reach out to you within 24 hours by phone or email to confirm the time and how to pay.')+
      p(`Questions in the meantime? Reply to this email or write to <a href="mailto:${TEAM_REPLY_TO}">${TEAM_REPLY_TO}</a>.`)),
    text:`Hi ${first}, thank you for your interest in the ABTalks Studio. We have your request:\n\n${textRows(pairs)}\n\nNothing is booked or charged yet. Our team will reach out to you within 24 hours by phone or email to confirm the time and how to pay.\n\nQuestions: ${TEAM_REPLY_TO}`
  };
}

export function teamStudioRequestMail(r,to){
  const pairs=[['Name',r.name],['Phone',r.phone],['Email',r.email],['Package',PKG[r.package]??r.package],['Room',ROOM[r.resource]??r.resource],['Requested time',whenText(r)],['Price',inr(r.amount_inr)]];
  return {
    kind:'studio.team_request',id:`studio-request-team-${r.id}-${to}`,to,
    subject:`Studio request: ${r.name}, ${whenText(r)}`,
    html:layout('New Studio booking request',p('Call or email them to confirm the time and payment. The slot is <b>not</b> held on the website.')+rows(pairs)+
      p('All requests: <a href="https://www.abtalks.in/admin" style="color:#8a6d3b">abtalks.in/admin</a>')),
    text:`New Studio booking request. The slot is not held on the website.\n\n${textRows(pairs)}\n\nAll requests: https://www.abtalks.in/admin`
  };
}

export function bookingReminderMail(b){
  const first=String(b.name).split(' ')[0];
  const pairs=bookingPairs(b).filter(([k])=>k!=='Paid');
  return {
    kind:'studio.booking_reminder',id:`studio-reminder-${b.id}`,to:b.email,
    subject:`Tomorrow at ABTalks Studio: ${whenText(b)}`,
    html:layout('See you tomorrow',p(`Hi ${esc(first)}, a quick reminder about your session tomorrow.`)+rows(pairs)+
      p(`<b>Where:</b> ${esc(STUDIO_ADDRESS)}. ${mapLink()}. Please arrive 10 minutes early.`)+
      p(`Running late or need to reschedule? Write to <a href="mailto:${TEAM_REPLY_TO}">${TEAM_REPLY_TO}</a>.`)),
    text:`Hi ${first}, a reminder about your ABTalks Studio session tomorrow.\n\n${textRows(pairs)}\n\nWhere: ${STUDIO_ADDRESS}\nMap: ${STUDIO_MAP}\nPlease arrive 10 minutes early.\nQuestions: ${TEAM_REPLY_TO}`
  };
}

/** Alert to the team. A paid-too-late booking (status conflict) is flagged for a refund. */
export function teamBookingMail(b,to){
  const conflict=b.status==='conflict';
  const pairs=[...bookingPairs(b),['Name',b.name],['Email',b.email],['Phone',b.phone],['Test payment',b.is_test?'Yes':'No']];
  const title=conflict?'Paid, but the slot was taken: refund needed':'New studio booking';
  return {
    kind:'studio.team_booking',id:`studio-team-${b.id}-${to}`,to,
    subject:`${conflict?'⚠ Refund needed: ':''}${b.is_test?'[TEST] ':''}Studio booking: ${b.name}, ${whenText(b)}`,
    html:layout(title,(conflict?p('This customer paid after their 15-minute hold ran out, and someone else had taken the slot. Refund them from the Razorpay dashboard or offer another time.'):'')+rows(pairs)+
      p('All bookings: <a href="https://www.abtalks.in/admin" style="color:#8a6d3b">abtalks.in/admin</a>')),
    text:`${title}\n\n${textRows(pairs)}\n\nAll bookings: https://www.abtalks.in/admin`
  };
}

export function guestThanksMail(g){
  const first=String(g.name).split(' ')[0];
  return {
    kind:'podcast.guest_thanks',id:`guest-thanks-${g.id}`,to:g.email,
    subject:`Thank you for suggesting ${g.guest} to ABTalksOnAI`,
    html:layout('Thank you for the suggestion',p(`Hi ${esc(first)}, thank you for suggesting <b>${esc(g.guest)}</b> for the ABTalksOnAI podcast.`)+
      p('Our team reads every suggestion. If it is a fit, we will reach out to them, and we may write to you if we need anything more.')+
      p('Meanwhile, the latest conversations are at <a href="https://www.abtalks.in" style="color:#8a6d3b">abtalks.in</a>.')),
    text:`Hi ${first}, thank you for suggesting ${g.guest} for the ABTalksOnAI podcast.\nOur team reads every suggestion. If it is a fit, we will reach out to them.\n\nhttps://www.abtalks.in`
  };
}

export function teamGuestMail(g,to){
  const pairs=[['Suggested guest',g.guest],['Suggested by',g.name],['Email',g.email]];
  return {
    kind:'podcast.team_guest',id:`guest-team-${g.id}-${to}`,to,
    subject:`Guest suggestion: ${g.guest}`,
    html:layout('New guest suggestion',rows(pairs)+p(`<b>Why:</b><br>${esc(g.reason).replace(/\n/g,'<br>')}`)+
      p('All suggestions: <a href="https://www.abtalks.in/admin" style="color:#8a6d3b">abtalks.in/admin</a>')),
    text:`New guest suggestion\n\n${textRows(pairs)}\n\nWhy:\n${g.reason}\n\nAll suggestions: https://www.abtalks.in/admin`
  };
}

const dayText=iso=>new Date(`${iso}T00:00:00Z`)
  .toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
/** A date column from Postgres or a yyyy-mm-dd string. The driver builds a date column as local midnight, so read it locally. */
const isoDay=d=>{
  if(typeof d==='string')return d.slice(0,10);
  const x=new Date(d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;
};

export function teamCampusMail(c,to){
  const pairs=[['Institute / university',c.institute],['Name',c.name],['Phone',`${c.dial} ${c.phone}`],
    ['Preferred date',dayText(isoDay(c.preferred_date))],['Mode',c.mode]];
  return {
    kind:'podcast.team_campus',id:`campus-team-${c.id}-${to}`,to,
    subject:`Campus workshop enquiry: ${c.institute}`,
    html:layout('New campus workshop enquiry',rows(pairs)+
      p('All enquiries: <a href="https://www.abtalks.in/admin" style="color:#8a6d3b">abtalks.in/admin</a>')),
    text:`New campus workshop enquiry\n\n${textRows(pairs)}\n\nAll enquiries: https://www.abtalks.in/admin`
  };
}

export function teamJoinMail(j,to){
  const pairs=[['Name',j.name],['LinkedIn',j.linkedin],['Mobile',`${j.dial} ${j.phone}`],['Location',j.location],
    ['Available dates',(j.dates||[]).map(d=>dayText(isoDay(d))).join(', ')],['Mode',j.mode]];
  const html=rows(pairs).replace(esc(j.linkedin),`<a href="${esc(j.linkedin)}" style="color:#8a6d3b">${esc(j.linkedin)}</a>`);
  return {
    kind:'podcast.team_join',id:`join-team-${j.id}-${to}`,to,
    subject:`Join Us request: ${j.name}`,
    html:layout('New Join Us request',html+
      p('All requests: <a href="https://www.abtalks.in/admin" style="color:#8a6d3b">abtalks.in/admin</a>')),
    text:`New Join Us request\n\n${textRows(pairs)}\n\nAll requests: https://www.abtalks.in/admin`
  };
}

/* ---------- event registrations (/event) ---------- */

const EVENT_LOOK={label:'Events',foot:'ABTalksOnAI'};
const utcStamp=d=>new Date(d).toISOString().replace(/[-:]|\.\d{3}/g,'');
export const eventCalendarUrl=()=>'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:EVENT.name,
  dates:`${utcStamp(EVENT.starts_at)}/${utcStamp(EVENT.ends_at)}`,details:`Online, on Zoom. We email the link to everyone who registered. ${EVENT.page}`,location:'Zoom'});
const eventPairs=()=>[['Event',EVENT.name],['When',`${whenText(EVENT)} IST`],['Where','Online, on Zoom']];
const joinHtml=url=>`<p style="margin:0 0 18px"><a href="${esc(url)}" style="display:inline-block;background:#191513;color:#ffffff;padding:13px 22px;border-radius:999px;font-size:15px;font-weight:bold;text-decoration:none">Join on Zoom</a></p>`+
  p(`Or open this link: <a href="${esc(url)}" style="color:#8a6d3b;word-break:break-all">${esc(url)}</a>`);
const linkLater='We will email you the Zoom link before the event.';
const askText='Bring a question: you can ask it in the Zoom chat during the live Q&A.';
const helpHtml=p(`Cannot make it, or need help? Reply to this email or write to <a href="mailto:${TEAM_REPLY_TO}">${TEAM_REPLY_TO}</a>.`);

export function eventConfirmedMail(r,joinUrl){
  const first=String(r.name).split(' ')[0];
  return {
    kind:'event.registered',id:`event-registered-${r.id}`,to:r.email,essential:true,
    subject:`You're registered: ${EVENT.name}`,
    html:layout("You're registered",p(`Hi ${esc(first)}, your place is saved. Here are the details:`)+rows(eventPairs())+
      (joinUrl?joinHtml(joinUrl):p(`<b>${linkLater}</b>`))+
      p(`<a href="${esc(eventCalendarUrl())}" style="color:#8a6d3b">Add it to Google Calendar</a>`)+p(esc(askText))+p('To join from the website, log in at <a href="https://www.abtalks.in/event" style="color:#8a6d3b">abtalks.in/event</a> with this email and your password.')+helpHtml,EVENT_LOOK),
    text:`Hi ${first}, your place is saved.\n\n${textRows(eventPairs())}\n\n${joinUrl?`Join on Zoom: ${joinUrl}`:linkLater}\n\nAdd it to Google Calendar: ${eventCalendarUrl()}\n\n${askText}\n\nTo join from the website, log in at https://www.abtalks.in/event with this email and your password.\n\nQuestions: ${TEAM_REPLY_TO}`
  };
}

export function eventReminderMail(r,joinUrl){
  const first=String(r.name).split(' ')[0];
  return {
    kind:'event.reminder',id:`event-reminder-${r.id}`,to:r.email,
    subject:`Tomorrow: ${EVENT.name}`,
    html:layout('See you tomorrow',p(`Hi ${esc(first)}, the roundtable you registered for is tomorrow.`)+rows(eventPairs())+
      (joinUrl?joinHtml(joinUrl):p(`<b>${linkLater}</b>`))+p(esc(askText))+helpHtml,EVENT_LOOK),
    text:`Hi ${first}, the roundtable you registered for is tomorrow.\n\n${textRows(eventPairs())}\n\n${joinUrl?`Join on Zoom: ${joinUrl}`:linkLater}\n\n${askText}\n\nQuestions: ${TEAM_REPLY_TO}`
  };
}

/** Sent on the day. The id holds a mark of the link, so a corrected link is a new email and not a repeat. */
export function eventJoinMail(r,joinUrl){
  const first=String(r.name).split(' ')[0];
  const mark=createHash('sha256').update(joinUrl).digest('hex').slice(0,10);
  return {
    kind:'event.join',id:`event-join-${r.id}-${mark}`,to:r.email,essential:true,
    subject:`Your Zoom link for today: ${EVENT.name}`,
    html:layout('Your Zoom link',p(`Hi ${esc(first)}, the roundtable is today. Use this link to join:`)+joinHtml(joinUrl)+rows(eventPairs())+p(esc(askText))+helpHtml,EVENT_LOOK),
    text:`Hi ${first}, the roundtable is today.\n\nJoin on Zoom: ${joinUrl}\n\n${textRows(eventPairs())}\n\n${askText}\n\nQuestions: ${TEAM_REPLY_TO}`
  };
}

/** Tells the team that people are waiting for a link nobody has saved. */
export function teamLinkMissingMail(count,day,to){
  const t=`${count} people have registered for the ${EVENT.name} (${whenText(EVENT)} IST), and the Zoom link is not saved yet. Add it in the admin, under Event, so it can be emailed to them.`;
  return {
    kind:'event.team_link_missing',id:`event-link-missing-${EVENT.id}-${day}-${to}`,to,essential:true,
    subject:`Action needed: add the Zoom link for ${EVENT.name}`,
    html:layout('The Zoom link is missing',p(esc(t))+p('<a href="https://www.abtalks.in/admin" style="color:#8a6d3b">Open the admin</a>'),EVENT_LOOK),
    text:`${t}\n\nhttps://www.abtalks.in/admin`
  };
}

export function adminCodeMail(email,code){
  return {
    kind:'admin.login_code',id:`admin-code-${email}-${Date.now()}`,to:email,essential:true,sensitive:true,
    subject:`Your ABTalks admin code: ${code}`,
    html:layout('Your sign-in code',p(`Use this code to sign in to the ABTalks admin. It works for 10 minutes.`)+
      `<p style="margin:8px 0 18px;font-size:32px;letter-spacing:.3em;font-weight:bold;color:#191513">${code}</p>`+
      p('If you did not ask for this, you can ignore this email.')),
    text:`Your ABTalks admin code: ${code}\nIt works for 10 minutes. If you did not ask for it, ignore this email.`
  };
}
