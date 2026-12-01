import {useEffect,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import {portraitSrc} from '../episodes';
import {guestCards as voices,guestInitials} from '../featured-guests';
import {socialLinksFor} from '../guest-linkedin';
import {SocialBadge} from './linkedin-badge';
import {useEpisodeCatalogue} from '../episode-feed';
import {usePlayer} from './site';
import {MotionToggle,useMotionPaused} from './motion-preference';

const SPEED=36; // pixels per second
const RESUME_MS=2000; // pause after a swipe, wheel or trackpad scroll

/**
 * Compact guest cards that drift right to left in an endless loop. The strip is a real horizontal
 * scroller, so it can also be swiped or scrolled by hand; three copies of the list keep the loop seamless.
 */
export function FeaturedVoices(){
 const {archiveEpisodes}=useEpisodeCatalogue();
 const {play}=usePlayer();
 const scroller=useRef<HTMLDivElement>(null);
 // Set by the arrows (and by swipes) so the automatic drift waits while the reader is in control.
 const holdUntil=useRef(0); const motionPaused=useRef(false);
 motionPaused.current=useMotionPaused();
 const [seen,setSeen]=useState(false);
 const [reduced,setReduced]=useState(()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);

 useEffect(()=>{
  const media=matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setReduced(media.matches);
  media.addEventListener('change',change);return()=>media.removeEventListener('change',change);
 },[]);

 useEffect(()=>{
  const el=scroller.current;if(!el||reduced)return;
  let frame=0,last=0,pos=0,visible=false,hover=false,focus=false,touching=false;
  // Width of one full set of cards (including gaps).
  const span=()=>{const items=el.querySelectorAll<HTMLElement>('.fv-item');return items.length>voices.length?items[voices.length].offsetLeft-items[0].offsetLeft:0};
  /** Keeps the position inside the middle copy; the jump is exactly one set, so it cannot be seen. */
  const wrap=(value:number)=>{const s=span();if(!s)return value;if(value<s*.5)return value+s;if(value>=s*1.5)return value-s;return value};
  pos=span();el.scrollLeft=pos;
  const tick=(now:number)=>{
   frame=requestAnimationFrame(tick);
   const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
   // If the reader moved the strip themselves, carry on from where they left it.
   if(Math.abs(el.scrollLeft-pos)>2)pos=el.scrollLeft;
   if(touching)return;
   const paused=hover||focus||motionPaused.current||now<holdUntil.current;
   const next=wrap(pos+(paused?0:SPEED*dt));
   if(next!==pos||!paused){pos=next;el.scrollLeft=pos}
  };
  const run=()=>{const on=visible&&!document.hidden;if(on&&!frame){last=0;frame=requestAnimationFrame(tick)}else if(!on&&frame){cancelAnimationFrame(frame);frame=0}};
  const io=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);run()});
  io.observe(el);
  const hold=()=>{holdUntil.current=performance.now()+RESUME_MS};
  const enter=(e:PointerEvent)=>{if(e.pointerType==='mouse')hover=true};
  const leave=(e:PointerEvent)=>{if(e.pointerType==='mouse')hover=false};
  const touchStart=()=>{touching=true};
  const touchEnd=()=>{touching=false;hold()};
  const focusIn=(e:FocusEvent)=>{focus=(e.target as HTMLElement).matches(':focus-visible')};
  const focusOut=()=>{focus=false};
  const resize=()=>{pos=wrap(el.scrollLeft);el.scrollLeft=pos};
  el.addEventListener('pointerenter',enter);el.addEventListener('pointerleave',leave);
  el.addEventListener('touchstart',touchStart,{passive:true});el.addEventListener('touchend',touchEnd);el.addEventListener('touchcancel',touchEnd);
  el.addEventListener('wheel',hold,{passive:true});el.addEventListener('focusin',focusIn);el.addEventListener('focusout',focusOut);
  document.addEventListener('visibilitychange',run);addEventListener('resize',resize);
  return()=>{
   cancelAnimationFrame(frame);io.disconnect();
   el.removeEventListener('pointerenter',enter);el.removeEventListener('pointerleave',leave);
   el.removeEventListener('touchstart',touchStart);el.removeEventListener('touchend',touchEnd);el.removeEventListener('touchcancel',touchEnd);
   el.removeEventListener('wheel',hold);el.removeEventListener('focusin',focusIn);el.removeEventListener('focusout',focusOut);
   document.removeEventListener('visibilitychange',run);removeEventListener('resize',resize);
  };
 },[reduced]);

 useEffect(()=>{
  const el=scroller.current;if(!el)return;
  const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){setSeen(true);io.disconnect()}},{threshold:.2});
  io.observe(el);return()=>io.disconnect();
 },[]);
 /** Moves one card left or right. */
 const step=(direction:1|-1)=>{
  const el=scroller.current;if(!el)return;
  const items=el.querySelectorAll<HTMLElement>('.fv-item');if(items.length<2)return;
  const card=items[1].offsetLeft-items[0].offsetLeft;
  if(!reduced){
   const set=items[voices.length].offsetLeft-items[0].offsetLeft;
   if(el.scrollLeft<set*.5+card)el.scrollLeft+=set;else if(el.scrollLeft>set*1.5-card)el.scrollLeft-=set;
  }
  holdUntil.current=performance.now()+3500;
  el.scrollBy({left:direction*card,behavior:reduced?'instant':'smooth'});
 };
 const open=(id?:string)=>{const e=archiveEpisodes.find(x=>x.id===id);if(e)play(e)};
 const copies=reduced?[1]:[0,1,2];
 return <div className="fv-wrap">
  <div className="fv-nav">
   <MotionToggle/>
   <button type="button" aria-label="Previous guest" onClick={()=>step(-1)}><ChevronLeft size={20} aria-hidden="true"/></button>
   <button type="button" aria-label="Next guest" onClick={()=>step(1)}><ChevronRight size={20} aria-hidden="true"/></button>
  </div>
  <div className={`fv${seen?' is-seen':''}`} ref={scroller} role="region" aria-roledescription="carousel" aria-label="Featured conversations">
  <ul className="fv-track">
   {copies.map(copy=>voices.map(v=>{
    // Only the middle copy is announced and reachable by keyboard; the others exist for the loop.
    const repeat=copy!==1;
    const card=<><span className="fv-photo">{v.photo?<img src={portraitSrc(v.photo)} alt="" width="220" height="200" draggable={false} style={v.position?{objectPosition:v.position}:undefined}/>:<span className="guest-initials-tile" aria-hidden="true">{guestInitials(v.name)}</span>}</span>
     <span className="fv-text"><strong>{v.name}</strong>{v.note&&<small>{v.note}</small>}</span></>;
    return <li key={`${v.name}-${copy}`} className="fv-item" aria-hidden={repeat||undefined}>
     {v.episodeId
      ?<button type="button" className="fv-card" tabIndex={repeat?-1:0} onClick={()=>open(v.episodeId)} aria-label={`Watch the conversation with ${v.name}`}>{card}</button>
      :<div className="fv-card is-static">{card}</div>}
     {/* Beside the card, not inside it, so following the link never starts the video. */}
     {socialLinksFor(v.name).map(l=><SocialBadge key={l.url} {...l} tabIndex={repeat?-1:undefined}/>)}
    </li>}))}
  </ul>
  </div>
 </div>;
}
