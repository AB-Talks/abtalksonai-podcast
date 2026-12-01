/** Join Us form: country codes, dates and validation (the rules themselves live in join-rules.js). */
import {validateJoin} from './join-rules.js';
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


const dialOf=(d:ConnectData)=>(d.dial==='other'?d.customDial.trim():d.dial);
export const fullPhone=(d:ConnectData)=>`${dialOf(d)} ${d.phone.trim()}`;

/** The same rules the server checks (src/join-rules.js). */
export function validate(d:ConnectData){
 return validateJoin({...d,dial:dialOf(d)},todayISO(),maxDateISO()) as Partial<Record<FieldName,string>>;
}
