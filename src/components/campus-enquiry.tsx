import {useId,useRef,useState,type FormEvent} from 'react';
import {ArrowUpRight,Check,MapPin,Video,X} from 'lucide-react';
import {CAMPUS_RECIPIENT,isoDate,normalise,validateEnquiry,type CampusErrors} from '../campus-enquiry-rules.js';
import {dialCodes} from '../connect-email';

const EMPTY={name:'',institute:'',country:'India',customDial:'',phone:'',date:'',mode:'',website:''};
const FAILED=`We couldn't send your enquiry. Please try again, or email ${CAMPUS_RECIPIENT}.`;
const TIMEOUT_MS=30000;

const todayISO=()=>isoDate(new Date());
const maxISO=()=>{const d=new Date();d.setFullYear(d.getFullYear()+2);return isoDate(d)};

/** The "Plan a campus workshop" button, its enquiry form and the confirmation. */
export function CampusEnquiryButton({className,iconSize}:{className:string;iconSize:number}){
 const id=useId();
 const modal=useRef<HTMLDialogElement>(null);
 const thanks=useRef<HTMLDialogElement>(null);
 const form=useRef<HTMLFormElement>(null);
 const busy=useRef(false);
 const [data,setData]=useState(EMPTY);
 const [tried,setTried]=useState(false);
 const [touched,setTouched]=useState<Record<string,boolean>>({});
 const [sending,setSending]=useState(false);
 const [failure,setFailure]=useState('');
 const [serverErrors,setServerErrors]=useState<CampusErrors>({});

 const dial=data.country==='other'?data.customDial.trim():dialCodes.find(([,c])=>c===data.country)![0];
 const enquiry=normalise({...data,dial});
 const errors={...validateEnquiry(enquiry,todayISO(),maxISO()),...serverErrors};
 const shown=(f:keyof CampusErrors)=>tried||touched[f]?errors[f]:undefined;
 const set=(key:keyof typeof EMPTY,value:string)=>{setData(d=>({...d,[key]:value}));setServerErrors({});setFailure('')};
 const touch=(f:string)=>setTouched(t=>({...t,[f]:true}));
 const field=(f:keyof CampusErrors)=>({'aria-invalid':Boolean(shown(f)),'aria-describedby':shown(f)?`${id}-${f}-error`:undefined,onBlur:()=>touch(f)});
 const error=(f:keyof CampusErrors)=>shown(f)&&<p className="ce-error" id={`${id}-${f}-error`} role="alert">{shown(f)}</p>;
 const focusFirstInvalid=()=>setTimeout(()=>form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),0);

 const close=()=>{if(!busy.current)modal.current?.close()};

 const submit=async(event:FormEvent)=>{
  event.preventDefault();
  if(busy.current)return; // one request at a time
  setTried(true);setFailure('');
  if(Object.keys(validateEnquiry(enquiry,todayISO(),maxISO())).length){focusFirstInvalid();return}
  busy.current=true;setSending(true);
  const abort=new AbortController();const timer=window.setTimeout(()=>abort.abort(),TIMEOUT_MS);
  try{
   const response=await fetch('/api/campus-enquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...enquiry,website:data.website}),signal:abort.signal});
   const result=await response.json().catch(()=>null) as {ok?:boolean;error?:string;errors?:CampusErrors}|null;
   // Success is shown only when the server says the email was accepted.
   if(response.ok&&result?.ok===true){
    modal.current?.close();
    setData(EMPTY);setTried(false);setTouched({});setServerErrors({});
    thanks.current?.showModal();
   }else if(result?.errors){setServerErrors(result.errors);focusFirstInvalid()}
   else setFailure(response.status===429&&result?.error?result.error:FAILED);
  }catch{setFailure(FAILED)}
  finally{clearTimeout(timer);busy.current=false;setSending(false)}
 };

 return <>
  <button type="button" className={className} aria-haspopup="dialog" onClick={()=>modal.current?.showModal()}>Plan a campus workshop <ArrowUpRight size={iconSize} aria-hidden="true"/></button>

  <dialog ref={modal} className="ce-dialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-subtitle`}
   onCancel={e=>{if(busy.current)e.preventDefault()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
   <div className="ce-sheet">
    <div className="ce-head">
     <div><h2 id={`${id}-title`}>Plan Your Campus Workshop</h2><p id={`${id}-subtitle`}>Share your details and our team will connect with you to plan the workshop.</p></div>
     <button type="button" className="ce-close" onClick={close} disabled={sending} aria-label="Close enquiry form"><X size={20} aria-hidden="true"/></button>
    </div>
    <form ref={form} className="ce-form" onSubmit={submit} noValidate>
     <div className="ce-field">
      <label htmlFor={`${id}-name`}>Your Name</label>
      <input id={`${id}-name`} type="text" autoComplete="name" required maxLength={100} value={data.name} onChange={e=>set('name',e.target.value)} {...field('name')}/>
      {error('name')}
     </div>
     <div className="ce-field">
      <label htmlFor={`${id}-institute`}>Institute / University Name</label>
      <input id={`${id}-institute`} type="text" autoComplete="organization" required maxLength={150} value={data.institute} onChange={e=>set('institute',e.target.value)} {...field('institute')}/>
      {error('institute')}
     </div>
     <div className="ce-field">
      <label htmlFor={`${id}-phone`}>Contact Number</label>
      <div className="ce-phone">
       <select aria-label="Country code" value={data.country} onChange={e=>set('country',e.target.value)}>
        {dialCodes.map(([code,country])=><option key={country} value={country}>{code} {country}</option>)}
        <option value="other">Other code…</option>
       </select>
       {data.country==='other'&&<input className="ce-dial" type="text" inputMode="tel" aria-label="Country code, for example +353" placeholder="+353" maxLength={5} value={data.customDial} onChange={e=>set('customDial',e.target.value)}/>}
       <input id={`${id}-phone`} type="tel" autoComplete="tel-national" inputMode="tel" required maxLength={20} value={data.phone} onChange={e=>set('phone',e.target.value)} {...field('phone')}/>
      </div>
      {error('phone')}
     </div>
     <div className="ce-field">
      <label htmlFor={`${id}-date`}>Preferred Workshop Date</label>
      <input id={`${id}-date`} type="date" required min={todayISO()} max={maxISO()} value={data.date} onChange={e=>set('date',e.target.value)} {...field('date')}/>
      {error('date')}
     </div>
     <fieldset className="ce-field ce-modes" aria-describedby={shown('mode')?`${id}-mode-error`:undefined}>
      <legend>Workshop Mode</legend>
      <div>{([['Virtual',Video],['Offline',MapPin]] as const).map(([mode,Icon])=><label key={mode} className={data.mode===mode?'is-selected':''}>
       <input type="radio" name={`${id}-mode`} value={mode} checked={data.mode===mode} aria-invalid={Boolean(shown('mode'))} onChange={()=>{set('mode',mode);touch('mode')}}/>
       <Icon size={18} strokeWidth={1.7} aria-hidden="true"/><span>{mode}</span>
      </label>)}</div>
      {error('mode')}
     </fieldset>
     <div className="ce-trap" aria-hidden="true"><label>Leave this empty<input type="text" tabIndex={-1} autoComplete="off" value={data.website} onChange={e=>set('website',e.target.value)}/></label></div>
     {failure&&<p className="ce-failure" role="alert">{failure}</p>}
     <button type="submit" className="ce-submit" disabled={sending} aria-busy={sending}>{sending?<><span className="ce-spinner" aria-hidden="true"/>Sending…</>:'Submit Enquiry'}</button>
    </form>
   </div>
  </dialog>

  <dialog ref={thanks} className="ce-dialog ce-thanks" aria-labelledby={`${id}-thanks`}>
   <div className="ce-sheet">
    <span className="ce-tick" aria-hidden="true"><Check size={28}/></span>
    <p id={`${id}-thanks`}>Thank You! Your campus workshop enquiry has been submitted successfully. Our team will contact you soon.</p>
    <button type="button" className="ce-submit" onClick={()=>thanks.current?.close()}>Close</button>
   </div>
  </dialog>
 </>;
}
