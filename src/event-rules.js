/**
 * The event on /event and the rules for registering, used by api/event/register.ts and the emails.
 * public/event/index.html and roundtable.ics repeat the date and choices; tests/event.test.ts fails if they differ.
 */
import {clean,hasLetter,phoneError} from './campus-enquiry-rules.js';

export const EVENT={
 id:'ai-leaders-roundtable-2027',
 name:'AI Leaders’ Roundtable Discussion',
 starts_at:'2027-01-30T19:30:00+05:30',
 ends_at:'2027-01-30T21:30:00+05:30',
 page:'https://www.abtalks.in/event',
};
export const CATEGORIES=['Student','IT professional','Technology leader','Founder','Startup','Investor'];

/** Registration closes when the event ends, so a late visitor can still get the link. */
export const eventOver=(now=Date.now())=>now>=Date.parse(EVENT.ends_at);

/** @param {unknown} raw */
export function normaliseRegistration(raw){
 const r=/** @type {Record<string,unknown>} */(raw&&typeof raw==='object'?raw:{});
 return {name:clean(r.name),email:clean(r.email).toLowerCase(),dial:clean(r.dial),phone:clean(r.phone),category:clean(r.category),
  organization:clean(r.organization),designation:clean(r.designation),country:clean(r.country)};
}

/** @param {ReturnType<typeof normaliseRegistration>} d @returns {Record<string,string>} */
export function validateRegistration(d){
 /** @type {Record<string,string>} */
 const errors={};
 if(d.name.length<2||d.name.length>100||!hasLetter(d.name))errors.name='Enter your full name.';
 if(d.email.length>200||!/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z\d-]{2,}$/i.test(d.email))errors.email='Enter a valid email address.';
 const phone=phoneError(d.dial,d.phone,'mobile number');if(phone)errors.phone=phone;
 if(d.category&&!CATEGORIES.includes(d.category))errors.category='Choose the option that fits you best.';
 for(const k of /** @type {const} */(['organization','designation','country']))if(d[k].length>120)errors[k]='Use 120 characters or fewer.';
 return errors;
}

/** The meeting link the team saves: https only, or empty to clear it. @param {unknown} v @returns {{url:string|null}|{error:string}} */
export function joinUrlFrom(v){
 const s=clean(v);if(!s)return {url:null};
 try{const u=new URL(s);if(u.protocol==='https:'&&s.length<=1000&&u.hostname.includes('.'))return {url:u.href}}catch{ /* not a link */ }
 return {error:'Paste the full meeting link, starting with https://'};
}

/** The message for a password that cannot be used, or '' when it is fine. */
export function passwordError(password){
  const p=String(password??'');
  return p.length<8?'Use at least 8 characters.':p.length>200?'Use 200 characters or fewer.':'';
}
