/** Validation and email generation for the Join Us connection form. */
export type ConnectData={name:string;linkedin:string;/** ISO yyyy-mm-dd */dates:string[];dial:string;customDial:string;phone:string;location:string;mode:''|'Virtual'|'In-Person'};
export type FieldName='name'|'linkedin'|'dates'|'phone'|'location'|'mode';

export const RECIPIENT='abtalks.podcast@gmail.com';

export const dialCodes:[string,string][]=[
 ['+91','India'],['+1','United States'],['+1','Canada'],['+44','United Kingdom'],['+971','UAE'],['+49','Germany'],['+972','Israel'],
 ['+61','Australia'],['+65','Singapore'],['+33','France'],['+31','Netherlands'],['+41','Switzerland'],['+46','Sweden'],['+34','Spain'],['+39','Italy'],
 ['+81','Japan'],['+82','South Korea'],['+86','China'],['+852','Hong Kong'],['+60','Malaysia'],['+62','Indonesia'],['+966','Saudi Arabia'],['+974','Qatar'],
 ['+27','South Africa'],['+234','Nigeria'],['+55','Brazil'],['+52','Mexico'],['+64','New Zealand'],['+880','Bangladesh'],['+94','Sri Lanka'],['+977','Nepal'],['+92','Pakistan'],
];

const pad=(n:number)=>String(n).padStart(2,'0');
export const todayISO=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
/** Latest selectable date: one year from today. */
export const maxDateISO=()=>{const d=new Date();d.setFullYear(d.getFullYear()+1);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
export const formatDate=(iso:string)=>{const [y,m,d]=iso.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})};

const LINKEDIN=/^(https?:\/\/)?([a-z]{2,3}\.)?linkedin\.com\/in\/[^/?#\s<>\x22'`{}|\^]+\/?([?#][^\s<>\x22]*)?$/i;
/** Email apps (notably on Windows) can cut off mailto links longer than this. */
export const MAILTO_SAFE_LENGTH=1900;
const hasLetter=(v:string)=>/\p{L}/u.test(v);
export const normaliseLinkedIn=(value:string)=>{const v=value.trim();return /^https?:\/\//i.test(v)?v:`https://${v}`};

const dialOf=(d:ConnectData)=>(d.dial==='other'?d.customDial.trim():d.dial);
const digitsOf=(d:ConnectData)=>d.phone.replace(/[\s\-().]/g,'');
export const fullPhone=(d:ConnectData)=>`${dialOf(d)} ${d.phone.trim()}`;

function phoneError(d:ConnectData){
 if(!d.phone.trim())return 'Enter your mobile number.';
 const dial=dialOf(d),digits=digitsOf(d);
 if(!/^\+[1-9]\d{0,3}$/.test(dial))return 'Enter a country code such as +353.';
 if(!/^\d+$/.test(digits))return 'Use digits only (spaces and dashes are fine). Do not repeat the country code.';
 if(dial==='+91')return /^[6-9]\d{9}$/.test(digits)?'':'Enter a 10-digit Indian mobile number.';
 if(dial==='+1')return /^\d{10}$/.test(digits)?'':'Enter a 10-digit number.';
 return digits.length>=6&&digits.length<=14&&dial.length-1+digits.length<=15?'':'Enter a valid mobile number.';
}

export function validate(d:ConnectData){
 const errors:Partial<Record<FieldName,string>>={};
 if(d.name.trim().length<2||!hasLetter(d.name))errors.name='Enter your full name.';
 if(!d.linkedin.trim())errors.linkedin='Enter your LinkedIn profile URL.';
 else if(!LINKEDIN.test(d.linkedin.trim()))errors.linkedin='Use a profile link such as https://www.linkedin.com/in/your-profile/';
 if(!d.dates.length)errors.dates='Add at least one available date.';
 else if(d.dates.some(x=>x<todayISO()))errors.dates='Remove any dates in the past.';
 else if(d.dates.some(x=>x>maxDateISO()))errors.dates='Choose dates within the next 12 months.';
 const phone=phoneError(d);if(phone)errors.phone=phone;
 if(d.location.trim().length<2||!hasLetter(d.location))errors.location='Enter your city and country.';
 if(!d.mode)errors.mode='Choose Virtual or In-Person.';
 return errors;
}

export function buildBody(d:ConnectData){
 const name=d.name.trim();
 return [
  'Dear ABTalksOnAI Team,','',
  'I hope you are doing well.','',
  'I am interested in connecting with ABTalksOnAI and would like to express my interest in participating in your podcast.','',
  'Please find my details below:','',
  'Personal Details:','',
  `Full Name: ${name}`,
  `LinkedIn Profile: ${d.linkedin.trim()}`,
  `Mobile Number: ${fullPhone(d)}`,
  `Current Location: ${d.location.trim()}`,'',
  'Availability Details:','',
  `Available Dates: ${d.dates.map(formatDate).join(', ')}`,
  `Preferred Participation Mode: ${d.mode}`,'',
  'I would be happy to connect and discuss the opportunity further. Please let me know if any additional information is required.','',
  'Looking forward to hearing from you.','',
  'Warm regards,',
  name,
 ].join('\r\n');
}

/** The subject is deliberately left empty: the visitor writes it in their email app. */
export const buildMailto=(d:ConnectData)=>`mailto:${RECIPIENT}?subject=&body=${encodeURIComponent(buildBody(d))}`;
