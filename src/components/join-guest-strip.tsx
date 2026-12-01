import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {portraitSrc} from '../episodes';
import {guestCards as guests,guestInitials} from '../featured-guests';

const STEP_MS=3000,SLIDE_MS=800;
const perView=()=>{const w=typeof window==='undefined'?1200:window.innerWidth;return w>=1000?4:w>=640?3:2};

/** Guest portraits with names and designations that slide one step to the left every 3 seconds and loop without a jump. */
export function JoinGuestStrip(){
 const n=guests.length;
 const reduced=useRef(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [v,setV]=useState(perView);
 const [index,setIndex]=useState(0);
 const [animate,setAnimate]=useState(true);
 const [paused,setPaused]=useState(false);

 useEffect(()=>{const on=()=>{const nv=perView();setV(cur=>{if(cur!==nv){setAnimate(false);setIndex(0)}return nv})};addEventListener('resize',on);return()=>removeEventListener('resize',on)},[]);
 useEffect(()=>{if(!animate){const t=window.setTimeout(()=>setAnimate(true),60);return()=>clearTimeout(t)}},[animate]);
 useEffect(()=>{guests.forEach(g=>{if(g.photo){const im=new Image();im.src=portraitSrc(g.photo)}})},[]);

 // Every 3 seconds, move one guest to the left.
 useEffect(()=>{
  if(paused||reduced.current)return;
  const t=window.setInterval(()=>{if(!document.hidden)setIndex(i=>Math.min(i+1,n))},STEP_MS);
  return()=>clearInterval(t);
 },[paused,n]);
 // After sliding onto the repeated copy of the first guests, snap back to the real start (unseen).
 useEffect(()=>{
  if(index!==n)return;
  const t=window.setTimeout(()=>{setAnimate(false);setIndex(0)},SLIDE_MS+40);
  return()=>clearTimeout(t);
 },[index,n]);

 const items=reduced.current?guests:[...guests,...guests.slice(0,v)];
 const total=items.length;
 const style={'--total':total,'--v':v} as CSSProperties;
 return <div className={`jgs${reduced.current?' is-static':''}`} role="region" aria-roledescription="carousel" aria-label="Our guests"
  onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocusCapture={()=>setPaused(true)} onBlurCapture={()=>setPaused(false)}>
  <ul className="jgs-track" style={{...style,transform:reduced.current?undefined:`translateX(calc(${index} * -100% / var(--total)))`,transition:animate&&!reduced.current?`transform ${SLIDE_MS}ms cubic-bezier(.65,0,.25,1)`:'none'}}>
   {items.map((g,i)=>{const clone=i>=n&&!reduced.current;return <li key={`${g.name}-${clone?'c':'o'}`} className="jgs-card" aria-hidden={clone||undefined}>
    <span className="jgs-photo">{g.photo?<img src={portraitSrc(g.photo)} alt={clone?'':`Portrait of ${g.name}`} draggable={false} style={g.position?{objectPosition:g.position}:undefined}/>:<span className="guest-initials-tile" aria-hidden="true">{guestInitials(g.name)}</span>}</span>
    <strong>{g.name}</strong>{g.note&&<small>{g.note}</small>}
   </li>})}
  </ul>
 </div>;
}
