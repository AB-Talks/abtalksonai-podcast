import {useCallback,useEffect,useRef,useState,type CSSProperties} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import {portraitSrc} from '../episodes';
import {useEpisodeCatalogue} from '../episode-feed';
import {usePlayer} from './site';

type Voice={name:string;label:string;note?:string;/** portrait file key in /assets/guests; omitted when no confirmed photo exists */photo?:string;episodeId:string};

/**
 * The confirmed guests for "A few familiar voices", in display order.
 * Designations are only filled in where the site already has one; nothing is invented.
 */
const voices:Voice[]=[
 {name:'pranav',label:'Pranav Pai',note:'Managing Partner & CIO, 3one4 Capital',photo:'pranav',episodeId:'OmSfxSfBE6I'},
 {name:'sunil',label:'Sunil Grover',note:'Managing Partner, G2C Ventures',photo:'sunil',episodeId:'m19dviOKDbk'},
 {name:'navisha',label:'Navisha',note:'Regional Head, Google',photo:'navisha',episodeId:'8hxy1D-lht8'},
 {name:'shlok',label:'Shlok Gupta',photo:'shlok',episodeId:'Wtr2BVEFfrI'},
 {name:'abhishek',label:'Abhishek Gupta',photo:'abhishek',episodeId:'qs4YkGZKAuM'},
 {name:'manish',label:'Dr. Manish Gupta',note:'Founder',photo:'manish',episodeId:'xrg3Pl1RbsU'},
 {name:'kathrin',label:'Prof. Dr. Kathrin Kind',note:'World Economic Forum GFC Member',photo:'kathrin',episodeId:'6ZsgA6UvOFk'},
 {name:'stefano',label:'Stefano Ferrara',note:'Co-founder, VenturOS · Investor',photo:'stefano',episodeId:'S8bp9Axa0EI'},
 {name:'malpani',label:'Dr. Aniruddha Malpani',note:'Founder & Angel Investor, Malpani Ventures',photo:'malpani',episodeId:'Z-SfLBIK87U'},
];

const AUTOPLAY_MS=3600,SLIDE_MS=700;
const perView=()=>{const w=typeof window==='undefined'?1200:window.innerWidth;return w>1000?3:w>640?2:1};
const initials=(label:string)=>label.replace(/^(Prof\.|Dr\.)\s*/g,'').split(/\s+/).filter(Boolean).slice(0,2).map(p=>p[0]).join('');

/** Horizontal carousel of confirmed guests: auto-advances, loops without a jump, pauses on hover, swipes on touch. */
export function GuestCarousel(){
 const {archiveEpisodes}=useEpisodeCatalogue();
 const {play}=usePlayer();
 const n=voices.length;
 const reduced=useRef(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [v,setV]=useState(perView);
 const [index,setIndex]=useState(0);
 const [animate,setAnimate]=useState(true);
 const [paused,setPaused]=useState(false);
 const touchX=useRef<number|null>(null);
 const total=n+v; // the first `v` guests are repeated at the end so the loop has no visible jump

 useEffect(()=>{const on=()=>{const nv=perView();setV(cur=>{if(cur!==nv){setAnimate(false);setIndex(0)}return nv})};addEventListener('resize',on);return()=>removeEventListener('resize',on)},[]);
 useEffect(()=>{if(!animate){const t=window.setTimeout(()=>setAnimate(true),60);return()=>clearTimeout(t)}},[animate]);
 // Preload every portrait once so slides never pop in.
 useEffect(()=>{voices.forEach(g=>{if(g.photo){const im=new Image();im.src=portraitSrc(g.photo)}})},[]);

 const next=useCallback(()=>setIndex(i=>Math.min(i+1,n)),[n]);
 const indexRef=useRef(0);
 indexRef.current=index;
 const prev=useCallback(()=>{
  const i=indexRef.current;
  if(i>0){setIndex(i-1);return}
  // From the first guest, jump (unseen) to the repeated copy at the end, then slide back one step.
  setAnimate(false);setIndex(n);
  window.setTimeout(()=>{setAnimate(true);setIndex(n-1)},80);
 },[n]);

 // After sliding onto the repeated copy, snap back to the real start without animation.
 useEffect(()=>{
  if(index!==n)return;
  const t=window.setTimeout(()=>{setAnimate(false);setIndex(0)},reduced.current?0:SLIDE_MS+40);
  return()=>clearTimeout(t);
 },[index,n]);

 useEffect(()=>{
  if(paused||reduced.current)return;
  const t=window.setInterval(()=>{if(!document.hidden)next()},AUTOPLAY_MS);
  return()=>clearInterval(t);
 },[paused,next]);

 const open=(id:string)=>{const e=archiveEpisodes.find(x=>x.id===id);if(e)play(e)};
 const items=[...voices,...voices.slice(0,v)];
 const style={'--total':total,'--v':v} as CSSProperties;
 return <div className="vc" role="region" aria-roledescription="carousel" aria-label="A few familiar voices"
  onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocusCapture={()=>setPaused(true)} onBlurCapture={()=>setPaused(false)}>
  <div className="vc-head">
   <h2 className="featured-voices-heading">A few familiar voices</h2>
   <div className="vc-controls">
    <button type="button" className="vc-arrow" aria-label="Previous guest" onClick={prev}><ChevronLeft size={20}/></button>
    <button type="button" className="vc-arrow" aria-label="Next guest" onClick={next}><ChevronRight size={20}/></button>
   </div>
  </div>
  <div className="vc-viewport" onKeyDown={e=>{if(e.key==='ArrowRight')next();else if(e.key==='ArrowLeft')prev()}}
   onTouchStart={e=>{touchX.current=e.touches[0].clientX}} onTouchEnd={e=>{const x=touchX.current;touchX.current=null;if(x===null)return;const dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>40)(dx<0?next:prev)()}}>
   <ul className="vc-track" style={{...style,transform:`translateX(calc(${index} * -100% / var(--total)))`,transition:animate&&!reduced.current?`transform ${SLIDE_MS}ms cubic-bezier(.65,0,.25,1)`:'none'}}>
    {items.map((g,i)=>{const clone=i>=n;return <li key={`${g.name}-${clone?'c':'o'}`} className="vc-slide" aria-hidden={clone||undefined}>
     <button type="button" className="vc-card" tabIndex={clone?-1:0} onClick={()=>open(g.episodeId)} aria-label={`Watch the conversation with ${g.label}`}>
      <span className="vc-photo">{g.photo?<img src={portraitSrc(g.photo)} alt="" draggable={false}/>:<span className="vc-initials" aria-hidden="true">{initials(g.label)}</span>}</span>
      <span className="vc-text"><strong>{g.label}</strong>{g.note&&<small>{g.note}</small>}</span>
     </button>
    </li>})}
   </ul>
  </div>
 </div>;
}
