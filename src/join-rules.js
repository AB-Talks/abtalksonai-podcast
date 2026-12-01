/**
 * Join Us request: validation shared by the form (src/connect-email.ts) and api/join/request.ts,
 * so the server enforces exactly what the visitor was told. Plain JavaScript so both can load it.
 */
import {clean,hasLetter,isDay,phoneError} from './campus-enquiry-rules.js';

/** @typedef {{name:string,linkedin:string,dates:string[],dial:string,phone:string,location:string,mode:string}} JoinRequest */
/** @typedef {Partial<Record<'name'|'linkedin'|'dates'|'phone'|'location'|'mode',string>>} JoinErrors */

export const JOIN_MODES=['Virtual','In-Person'];
export const MAX_DATES=10;
const LINKEDIN=/^(https?:\/\/)?([a-z]{2,3}\.)?linkedin\.com\/in\/[^/?#\s<>\x22'`{}|\^]+\/?([?#][^\s<>\x22]*)?$/i;

/** @param {string} value */
export const normaliseLinkedIn=value=>{const v=value.trim();return /^https?:\/\//i.test(v)?v:`https://${v}`};

/** @param {unknown} raw @returns {JoinRequest} */
export function normaliseJoin(raw){
 const r=/** @type {Record<string,unknown>} */(raw&&typeof raw==='object'?raw:{});
 const dates=Array.isArray(r.dates)?[...new Set(r.dates.map(clean).filter(Boolean))].sort().slice(0,MAX_DATES+1):[];
 return {name:clean(r.name),linkedin:clean(r.linkedin),dates,dial:clean(r.dial),phone:clean(r.phone),location:clean(r.location),mode:clean(r.mode)};
}

/**
 * @param {JoinRequest} d
 * @param {string} minDate earliest day accepted, yyyy-mm-dd
 * @param {string} maxDate latest day accepted, yyyy-mm-dd
 * @returns {JoinErrors}
 */
export function validateJoin(d,minDate,maxDate){
 /** @type {JoinErrors} */
 const errors={};
 if(d.name.trim().length<2||d.name.length>100||!hasLetter(d.name))errors.name='Enter your full name.';
 if(!d.linkedin.trim())errors.linkedin='Enter your LinkedIn profile URL.';
 else if(d.linkedin.length>200||!LINKEDIN.test(d.linkedin.trim()))errors.linkedin='Use a profile link such as https://www.linkedin.com/in/your-profile/';
 if(!d.dates.length)errors.dates='Add at least one available date.';
 else if(d.dates.length>MAX_DATES)errors.dates=`You can select up to ${MAX_DATES} dates.`;
 else if(d.dates.some(x=>!isDay(x)))errors.dates='Enter valid dates.';
 else if(d.dates.some(x=>x<minDate))errors.dates='Remove any dates in the past.';
 else if(d.dates.some(x=>x>maxDate))errors.dates='Choose dates within the next 12 months.';
 const phone=phoneError(d.dial,d.phone.trim(),'mobile number');if(phone)errors.phone=phone;
 if(d.location.trim().length<2||d.location.length>120||!hasLetter(d.location))errors.location='Enter your city and country.';
 if(!JOIN_MODES.includes(d.mode))errors.mode='Choose Virtual or In-Person.';
 return errors;
}
