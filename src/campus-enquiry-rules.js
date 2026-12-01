/**
 * Campus workshop enquiry: validation and email wording, shared by the form and api/campus-enquiry.ts
 * so the server enforces exactly what the visitor was told. Plain JavaScript so both can load it.
 */

/** @typedef {{name:string,institute:string,dial:string,phone:string,date:string,mode:string}} CampusEnquiry */
/** @typedef {Partial<Record<'name'|'institute'|'phone'|'date'|'mode',string>>} CampusErrors */

export const CAMPUS_RECIPIENT='abtalks.podcast@gmail.com';
export const MODES=['Virtual','Offline'];

const pad=n=>String(n).padStart(2,'0');
/** @param {Date} d */
export const isoDate=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;

/** One line of ordinary text: line breaks and control characters become spaces. @param {unknown} v */
export const clean=v=>String(typeof v==='string'?v:'').replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu,' ').replace(/\s+/g,' ').trim();

/** @param {unknown} raw @returns {CampusEnquiry} */
export function normalise(raw){
 const r=/** @type {Record<string,unknown>} */(raw&&typeof raw==='object'?raw:{});
 return {name:clean(r.name),institute:clean(r.institute),dial:clean(r.dial),phone:clean(r.phone),date:clean(r.date),mode:clean(r.mode)};
}

export const hasLetter=v=>/\p{L}/u.test(v);

/** Shared with the Join Us form. @param {string} dial @param {string} phone @param {string} [what] */
export function phoneError(dial,phone,what='contact number'){
 if(!phone)return `Enter your ${what}.`;
 if(!/^\+[1-9]\d{0,3}$/.test(dial))return 'Enter a country code such as +353.';
 const digits=phone.replace(/[\s\-().]/g,'');
 if(!/^\d+$/.test(digits))return 'Use digits only (spaces and dashes are fine). Do not repeat the country code.';
 if(dial==='+91')return /^[6-9]\d{9}$/.test(digits)?'':'Enter a 10-digit Indian mobile number.';
 if(dial==='+1')return /^\d{10}$/.test(digits)?'':'Enter a 10-digit number.';
 return digits.length>=6&&digits.length<=14&&dial.length-1+digits.length<=15?'':`Enter a valid ${what}.`;
}

/** A real calendar day written yyyy-mm-dd. */
export function isDay(v){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
 const d=new Date(`${v}T00:00:00Z`);
 return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===v;
}

/**
 * @param {CampusEnquiry} d
 * @param {string} minDate earliest day accepted, yyyy-mm-dd
 * @param {string} maxDate latest day accepted, yyyy-mm-dd
 * @returns {CampusErrors}
 */
export function validateEnquiry(d,minDate,maxDate){
 /** @type {CampusErrors} */
 const errors={};
 if(d.name.length<2||d.name.length>100||!hasLetter(d.name))errors.name='Enter your name.';
 if(d.institute.length<2||d.institute.length>150||!hasLetter(d.institute))errors.institute='Enter your institute or university name.';
 const phone=phoneError(d.dial,d.phone);if(phone)errors.phone=phone;
 if(!d.date)errors.date='Choose your preferred workshop date.';
 else if(!isDay(d.date))errors.date='Enter a valid date.';
 else if(d.date<minDate)errors.date='Choose today or a future date.';
 else if(d.date>maxDate)errors.date='Choose a date within the next two years.';
 if(!MODES.includes(d.mode))errors.mode='Choose Virtual or Offline.';
 return errors;
}

/** "2027-01-14" as "14 January 2027". @param {string} iso */
export const longDate=iso=>new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});

/** @param {CampusEnquiry} d */
export const emailSubject=d=>`New Campus Workshop Enquiry – ${d.institute}`;

/** @param {CampusEnquiry} d */
export const emailText=d=>[
 'Hello ABTalksOnAI Team,','',
 'A new campus workshop enquiry has been submitted through the website.','',
 'Enquiry Details:','',
 `- Name: ${d.name}`,
 `- Institute / University: ${d.institute}`,
 `- Contact Number: ${d.dial} ${d.phone}`,
 `- Preferred Date: ${longDate(d.date)}`,
 `- Workshop Mode: ${d.mode}`,'',
 'Please review the enquiry and contact the institute to discuss the workshop arrangements.','',
 'Regards,',
 'ABTalksOnAI Website',
].join('\n');
