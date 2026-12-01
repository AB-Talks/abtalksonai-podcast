// ABTalksOnAI Studio booking rules, Razorpay calls and database access.
// Prices and opening hours live here, on the server; the page only displays them.
import {createHmac,timingSafeEqual} from 'node:crypto';
import {neon} from '@neondatabase/serverless';

export const PACKAGES={
  record:{name:'Record',price:999,hours:1},
  full:{name:'Full Production',price:3999,hours:2},
  office:{name:'Office day',price:2500,hours:0}
};
/**
 * Prices in force. STUDIO_TEST_PRICE_INR (a whole number of rupees) charges that amount for every
 * package, for live payment tests; remove it to go back to the real prices.
 */
export function packages(env=process.env){
  const test=Number(env.STUDIO_TEST_PRICE_INR);
  if(!Number.isInteger(test)||test<1)return PACKAGES;
  return Object.fromEntries(Object.entries(PACKAGES).map(([k,p])=>[k,{...p,price:test}]));
}
export const OPEN_HOUR=9;
export const CLOSE_HOUR=22;
export const BOOKING_DAYS=14;
export const HOLD_MINUTES=15;
const LEAD_MINUTES=30;

/** Today's date in India as YYYY-MM-DD. */
export function indiaDate(at=new Date()){
  return new Date(at.getTime()+330*60000).toISOString().slice(0,10);
}
function addDays(date,n){
  const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);
}
function istAt(date,hour){
  return new Date(`${date}T${String(hour).padStart(2,'0')}:00:00+05:30`);
}

/** The room a package uses. */
export function resourceFor(pkg,set){
  if(pkg==='office')return 'office';
  return set==='2'?'set-2':'set-1';
}

/**
 * Checks a requested slot against the studio rules.
 * Returns {starts_at, ends_at, resource, package} or {error}.
 * @param {{pkg?:any,set?:any,date?:any,hour?:any}} req
 */
export function slotFor({pkg,set,date,hour},now=new Date()){
  const p=PACKAGES[pkg];
  if(!p)return {error:'Choose a package.'};
  if(pkg!=='office'&&set!=='1'&&set!=='2')return {error:'Choose a set.'};
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date+'T00:00:00Z')))return {error:'Choose a date.'};
  const today=indiaDate(now);
  if(date<today||date>addDays(today,BOOKING_DAYS-1))return {error:'That date is outside the booking window.'};
  const start=pkg==='office'?OPEN_HOUR:Number(hour);
  const end=pkg==='office'?CLOSE_HOUR:start+p.hours;
  if(!Number.isInteger(start)||start<OPEN_HOUR||end>CLOSE_HOUR)return {error:'Choose a time between 9 AM and 10 PM.'};
  const startsAt=istAt(date,start);
  if(startsAt.getTime()<now.getTime()+LEAD_MINUTES*60000)return {error:'That time has already passed.'};
  return {package:pkg,resource:resourceFor(pkg,set),starts_at:startsAt,ends_at:istAt(date,end)};
}

/** Cleans the customer's details, or returns {error}.
 * @param {{name?:any,email?:any,phone?:any}} c */
export function customerFrom({name,email,phone}){
  name=String(name??'').trim().replace(/\s+/g,' ');
  email=String(email??'').trim().toLowerCase();
  phone=String(phone??'').replace(/[^\d+]/g,'');
  if(name.length<2||name.length>80)return {error:'Enter your name.'};
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>120)return {error:'Enter a valid email.'};
  if(!/^\+?\d{10,15}$/.test(phone))return {error:'Enter a valid phone number.'};
  return {name,email,phone};
}

export function checkoutSignatureValid(orderId,paymentId,signature,secret){
  return safeEqual(createHmac('sha256',secret).update(`${orderId}|${paymentId}`).digest('hex'),signature);
}
export function webhookSignatureValid(rawBody,signature,secret){
  return safeEqual(createHmac('sha256',secret).update(rawBody).digest('hex'),signature);
}
function safeEqual(expected,given){
  if(typeof given!=='string')return false;
  const a=Buffer.from(expected),b=Buffer.from(given);
  return a.length===b.length&&timingSafeEqual(a,b);
}

export function db(){
  const url=process.env.DATABASE_URL;
  if(!url)throw new Error('DATABASE_URL is not set');
  return neon(url);
}

/** Online payment runs only when STUDIO_PAYMENTS is "on". Otherwise the page takes booking requests and the team calls back. */
export function paymentsOn(env=process.env){return String(env.STUDIO_PAYMENTS||'').trim().toLowerCase()==='on'}

export function razorpayKeys(){
  const id=process.env.RAZORPAY_KEY_ID,secret=process.env.RAZORPAY_KEY_SECRET;
  if(!id||!secret)return null;
  return {id,secret,test:id.startsWith('rzp_test_')};
}

export async function createRazorpayOrder(keys,{amountInr,receipt,notes}){
  const res=await fetch('https://api.razorpay.com/v1/orders',{
    method:'POST',
    headers:{'Content-Type':'application/json',Authorization:'Basic '+Buffer.from(`${keys.id}:${keys.secret}`).toString('base64')},
    body:JSON.stringify({amount:amountInr*100,currency:'INR',receipt,notes}),
    signal:AbortSignal.timeout(10000)
  });
  if(!res.ok)throw new Error(`Razorpay order failed: ${res.status}`);
  return res.json();
}

/** Holds that ran out unpaid free their slot again. */
export async function expireHolds(sql){
  await sql`update studio_bookings set status='expired', updated_at=now()
    where status='created' and created_at < now() - make_interval(mins => ${HOLD_MINUTES})`;
}

/** Booked and held ranges in the booking window, for the calendar. */
export async function busyRanges(sql,now=new Date()){
  await expireHolds(sql);
  const from=istAt(indiaDate(now),0),to=istAt(addDays(indiaDate(now),BOOKING_DAYS),0);
  return sql`select resource, starts_at, ends_at from studio_bookings
    where status in ('created','paid') and ends_at > ${from.toISOString()} and starts_at < ${to.toISOString()}
    order by starts_at`;
}

/**
 * Marks a booking paid by its Razorpay order. Safe to call twice (checkout and webhook).
 * Returns the booking, or null when the order is not a Studio booking.
 */
export async function markPaid(sql,orderId,paymentId){
  try{
    const rows=await sql`update studio_bookings set status='paid', razorpay_payment_id=${paymentId}, updated_at=now()
      where razorpay_order_id=${orderId} and status in ('created','expired','failed') returning *`;
    if(rows.length)return rows[0];
  }catch(e){
    // Paid after the hold ran out, and someone else holds the room now: keep the payment, flag it for a refund.
    if(e?.code!=='23P01')throw e;
    const rows=await sql`update studio_bookings set status='conflict', razorpay_payment_id=${paymentId}, updated_at=now()
      where razorpay_order_id=${orderId} and status<>'paid' returning *`;
    if(rows.length)return rows[0];
  }
  const rows=await sql`select * from studio_bookings where razorpay_order_id=${orderId}`;
  return rows[0]??null;
}

export function json(body,status=200){
  return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}

/** What the page shows after payment. */
export function publicBooking(b){
  return {id:b.id,status:b.status,package:PACKAGES[b.package]?.name??b.package,resource:b.resource,
    starts_at:new Date(b.starts_at).toISOString(),ends_at:new Date(b.ends_at).toISOString(),amount_inr:b.amount_inr};
}
