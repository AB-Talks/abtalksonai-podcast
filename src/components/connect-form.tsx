import {useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {ArrowUpRight,CalendarDays,Check,Linkedin,MapPin,Phone,Plus,User,Video,X} from 'lucide-react';
import {dialCodes,formatDate,maxDateISO,RECIPIENT,todayISO,validate,type ConnectData,type FieldName} from '../connect-email';

const EMPTY:ConnectData={name:'',linkedin:'',dates:[],dial:'+91',customDial:'',phone:'',location:'',mode:''};
const MAX_DATES=10;
const FAILED=`We couldn't send your details. Please try again, or email ${RECIPIENT}.`;
const TIMEOUT_MS=30000;

function Field({no,icon,title,labelFor,error,children}:{no:number;icon:ReactNode;title:string;labelFor?:string;error?:string;children:ReactNode}){
 const heading=<><span className="join-step-no" aria-hidden="true">{no}</span>{icon}<span>{title}</span></>;
 return <div className={`cf-card${error?' is-invalid':''}`}>
  {labelFor?<label className="cf-title" htmlFor={labelFor}>{heading}</label>:<div className="cf-title" id={`cf-title-${no}`}>{heading}</div>}
  {children}
  {error&&<p className="cf-error" id={`cf-error-${no}`} role="alert">{error}</p>}
 </div>;
}

/** Collects the visitor's details and sends them to the team: saved for the admin, with an email alert. */
export function ConnectForm(){
 const [data,setData]=useState<ConnectData>(EMPTY);
 const [pendingDate,setPendingDate]=useState('');
 const [dateNote,setDateNote]=useState('');
 // Several countries share a code (+1), so the list remembers the country that was picked.
 const [country,setCountry]=useState('India');
 const [touched,setTouched]=useState<Partial<Record<FieldName,boolean>>>({});
 const [tried,setTried]=useState(false);
 const [sending,setSending]=useState(false);
 const [sent,setSent]=useState(false);
 const [failure,setFailure]=useState('');
 const [serverErrors,setServerErrors]=useState<Partial<Record<FieldName,string>>>({});
 const [website,setWebsite]=useState('');
 const form=useRef<HTMLFormElement>(null);
 const timers=useRef<number[]>([]);
 useEffect(()=>()=>timers.current.forEach(clearTimeout),[]);

 const errors={...validate(data),...serverErrors};
 const shown=(f:FieldName)=>tried||touched[f]?errors[f]:undefined;
 const touch=(f:FieldName)=>setTouched(t=>({...t,[f]:true}));
 const set=<K extends keyof ConnectData>(key:K,value:ConnectData[K])=>{setData(d=>({...d,[key]:value}));setSent(false);setFailure('');setServerErrors({})};

 const addDate=()=>{
  if(!pendingDate){setDateNote('Pick a date first, then press Add date.');return}
  if(pendingDate<todayISO()){setDateNote('Choose today or a future date.');return}
  if(pendingDate>maxDateISO()){setDateNote('Choose a date within the next 12 months.');return}
  if(data.dates.includes(pendingDate)){setDateNote('That date is already selected.');return}
  if(data.dates.length>=MAX_DATES){setDateNote(`You can select up to ${MAX_DATES} dates.`);return}
  set('dates',[...data.dates,pendingDate].sort());setPendingDate('');setDateNote('');
 };

 const completed=6-Object.keys(validate(data)).length;
 const dirty=Boolean(pendingDate)||JSON.stringify(data)!==JSON.stringify(EMPTY);
 const clearForm=()=>{
  if(!window.confirm('Clear everything you have typed in this form?'))return;
  setData(EMPTY);setPendingDate('');setDateNote('');setCountry('India');setTouched({});setTried(false);setSent(false);setFailure('');setServerErrors({});
 };

 const focusFirstInvalid=()=>timers.current.push(window.setTimeout(()=>form.current?.querySelector<HTMLElement>('.cf-card.is-invalid input, .cf-card.is-invalid select')?.focus(),0));

 const submit=async(event:FormEvent)=>{
  event.preventDefault();
  if(sending)return; // one request at a time
  // A date picked in the calendar but not yet added still counts.
  const extra=pendingDate&&pendingDate>=todayISO()&&pendingDate<=maxDateISO()&&!data.dates.includes(pendingDate)&&data.dates.length<MAX_DATES;
  const full=extra?{...data,dates:[...data.dates,pendingDate].sort()}:data;
  if(extra){setData(full);setPendingDate('');setDateNote('')}
  setTried(true);setFailure('');setServerErrors({});
  if(Object.keys(validate(full)).length){focusFirstInvalid();return}
  setSending(true);
  const abort=new AbortController();const timer=window.setTimeout(()=>abort.abort(),TIMEOUT_MS);
  try{
   const dial=full.dial==='other'?full.customDial.trim():full.dial;
   const response=await fetch('/api/join/request',{method:'POST',headers:{'Content-Type':'application/json'},signal:abort.signal,
    body:JSON.stringify({name:full.name,linkedin:full.linkedin,dates:full.dates,dial,phone:full.phone,location:full.location,mode:full.mode,website})});
   const result=await response.json().catch(()=>null) as {ok?:boolean;error?:string;errors?:Partial<Record<FieldName,string>>}|null;
   // Success is shown only when the server says the details were saved.
   if(response.ok&&result?.ok===true){setSent(true);setData(EMPTY);setPendingDate('');setCountry('India');setTouched({});setTried(false)}
   else if(result?.errors){setServerErrors(result.errors);focusFirstInvalid()}
   else setFailure(FAILED);
  }catch{setFailure(FAILED)}
  finally{clearTimeout(timer);setSending(false)}
 };

 const invalid=(f:FieldName,no:number)=>({'aria-invalid':Boolean(shown(f)),'aria-describedby':shown(f)?`cf-error-${no}`:undefined});

 return <form className="cf" ref={form} onSubmit={submit} noValidate aria-label="Podcast connection form">
  <p className="cf-hint cf-required">All fields are required.</p>
  <Field no={1} icon={<User size={18} strokeWidth={1.7} aria-hidden="true"/>} title="Full Name" labelFor="cf-name" error={shown('name')}>
   <input id="cf-name" type="text" autoComplete="name" required maxLength={100} placeholder="Enter your full name" value={data.name} onChange={e=>set('name',e.target.value)} onBlur={()=>touch('name')} {...invalid('name',1)}/>
  </Field>

  <Field no={2} icon={<Linkedin size={18} strokeWidth={1.7} aria-hidden="true"/>} title="LinkedIn Profile URL" labelFor="cf-linkedin" error={shown('linkedin')}>
   <input id="cf-linkedin" type="url" inputMode="url" autoComplete="url" autoCapitalize="none" required maxLength={200} placeholder="https://www.linkedin.com/in/your-profile/" value={data.linkedin} onChange={e=>set('linkedin',e.target.value)} onBlur={()=>touch('linkedin')} {...invalid('linkedin',2)}/>
  </Field>

  <Field no={3} icon={<CalendarDays size={18} strokeWidth={1.7} aria-hidden="true"/>} title="Available Dates" labelFor="cf-date" error={shown('dates')}>
   <div className="cf-row">
    <input id="cf-date" type="date" min={todayISO()} max={maxDateISO()} value={pendingDate} onChange={e=>{setPendingDate(e.target.value);setDateNote('')}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addDate()}}} {...invalid('dates',3)}/>
    <button type="button" className="cf-add" onClick={addDate}><Plus size={16} aria-hidden="true"/>Add date</button>
   </div>
   <p className="cf-hint" aria-live="polite">{dateNote||'Add one or more preferred dates.'}</p>
   {data.dates.length>0&&<ul className="cf-chips" aria-label="Selected dates">{data.dates.map(d=><li key={d}><span>{formatDate(d)}</span><button type="button" aria-label={`Remove ${formatDate(d)}`} onClick={()=>{set('dates',data.dates.filter(x=>x!==d));touch('dates')}}><X size={14} aria-hidden="true"/></button></li>)}</ul>}
  </Field>

  <Field no={4} icon={<Phone size={18} strokeWidth={1.7} aria-hidden="true"/>} title="Mobile Number" labelFor="cf-phone" error={shown('phone')}>
   <div className="cf-row cf-phone">
    <select aria-label="Country code" autoComplete="tel-country-code" value={country} onChange={e=>{const name=e.target.value;setCountry(name);set('dial',dialCodes.find(c=>c[1]===name)?.[0]??'other')}}>
     {dialCodes.map(([code,name])=><option key={name} value={name}>{name} ({code})</option>)}
     <option value="other">Other</option>
    </select>
    {data.dial==='other'&&<input className="cf-dial" type="tel" aria-label="Country code, for example +353" placeholder="+code" maxLength={5} value={data.customDial} onChange={e=>set('customDial',e.target.value)} onBlur={()=>touch('phone')}/>}
    <input id="cf-phone" type="tel" inputMode="tel" autoComplete="tel-national" required maxLength={20} placeholder="Enter your mobile number" value={data.phone} onChange={e=>set('phone',e.target.value)} onBlur={()=>touch('phone')} {...invalid('phone',4)}/>
   </div>
  </Field>

  <Field no={5} icon={<MapPin size={18} strokeWidth={1.7} aria-hidden="true"/>} title="Current Location" labelFor="cf-location" error={shown('location')}>
   <input id="cf-location" type="text" autoComplete="address-level2" required maxLength={120} placeholder="Enter your city and country" value={data.location} onChange={e=>set('location',e.target.value)} onBlur={()=>touch('location')} {...invalid('location',5)}/>
  </Field>

  <Field no={6} icon={<Video size={18} strokeWidth={1.7} aria-hidden="true"/>} title="Availability: Virtual or In-Person" error={shown('mode')}>
   <div className="cf-modes" role="radiogroup" aria-labelledby="cf-title-6" aria-required="true" {...invalid('mode',6)}>
    {(['Virtual','In-Person'] as const).map(m=><label key={m} className={`cf-mode${data.mode===m?' is-on':''}`}>
     <input type="radio" name="cf-mode" value={m} checked={data.mode===m} onChange={()=>set('mode',m)}/>{m}
    </label>)}
   </div>
  </Field>

  <div className="ce-trap" aria-hidden="true"><label>Leave this empty<input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={e=>setWebsite(e.target.value)}/></label></div>
  <p className="cf-privacy">Your details are sent to the ABTalksOnAI team and kept as described in our <a href="/privacy">Privacy Policy</a>.</p>
  {!sent&&<p className="cf-progress" aria-live="polite">{completed} of 6 details complete{completed===6?'. Ready to send.':''}</p>}
  {failure&&<p className="cf-error cf-summary" role="alert">{failure}</p>}
  <button type="submit" className="join-cta cf-submit" disabled={sending} aria-busy={sending}>{sending?'Sending…':<>Send my details<ArrowUpRight size={17} aria-hidden="true"/></>}</button>
  {dirty&&<button type="button" className="cf-clear" onClick={clearForm}>Clear form</button>}
  {tried&&Object.keys(errors).length>0&&<p className="cf-error cf-summary" role="alert">{6-completed} {completed===5?'detail needs':'details need'} attention. Follow the message under each highlighted field.</p>}

  {sent&&<div className="cf-ready" role="status">
   <strong><Check size={18} aria-hidden="true"/>Thank you, your details have been sent</strong>
   <p>Our team will review them and get back to you within 24 hours, on the mobile number or LinkedIn profile you shared.</p>
  </div>}
 </form>;
}
