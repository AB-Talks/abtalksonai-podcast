import {useCallback,useEffect,useRef,useState} from 'react';
import {coverSrc,type Episode} from '../episodes';

const INTERVAL_MS=3000;

/**
 * One large episode thumbnail at a time, changing every 3 seconds with a crossfade.
 * Pauses while hovered or focused, can be changed with a swipe or the arrow keys, and is static for
 * visitors who prefer reduced motion.
 */
export function HeroBanner({episodes}:{episodes:Episode[]}){
 const list=episodes;
 const n=list.length;
 const [index,setIndex]=useState(0);
 const [prev,setPrev]=useState<number|null>(null);
 const [dir,setDir]=useState<'fwd'|'back'>('fwd');
 const [paused,setPaused]=useState(false);
 const [beat,setBeat]=useState(0); // bumps the timer again when a tick was skipped because the tab was hidden
 const reduced=useRef(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 const touchX=useRef<number|null>(null);

 const go=useCallback((to:number)=>{
  setIndex(cur=>{const next=((to%n)+n)%n;if(next!==cur){setPrev(cur);setDir(to<cur&&!(cur===n-1&&next===0)?'back':'fwd')}return next});
 },[n]);

 // Auto-advance. The timer restarts after every change, including manual ones, and stops while paused or hidden.
 useEffect(()=>{
  if(n<2||paused||reduced.current)return;
  const t=window.setTimeout(()=>{if(document.hidden)setBeat(b=>b+1);else go(index+1)},INTERVAL_MS);
  return()=>clearTimeout(t);
 },[index,paused,n,go,beat]);
 // Load the next thumbnail ahead of time so the crossfade never flashes.
 useEffect(()=>{if(n<2)return;const im=new Image();im.src=coverSrc(list[(index+1)%n])},[index,n,list]);
 // Drop the outgoing layer once the fade has finished.
 useEffect(()=>{if(prev===null)return;const t=window.setTimeout(()=>setPrev(null),800);return()=>clearTimeout(t)},[prev,index]);

 if(!n)return null;
 const current=list[index];
 return <div className="hero-banner-wrap" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocusCapture={()=>setPaused(true)} onBlurCapture={()=>setPaused(false)}
  role="region" aria-roledescription="carousel" aria-label="Featured conversations" data-dir={dir} tabIndex={0} onKeyDown={e=>{if(e.key==="ArrowRight")go(index+1);else if(e.key==="ArrowLeft")go(index-1)}}>
  <div className="hero-banner-frame" onTouchStart={e=>{touchX.current=e.touches[0].clientX}} onTouchEnd={e=>{const x=touchX.current;touchX.current=null;if(x===null)return;const dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>40)go(index+(dx<0?1:-1))}}>
   {prev!==null&&<img key={`p${list[prev].id}`} className="hero-banner-img is-prev" src={coverSrc(list[prev])} alt="" aria-hidden="true" draggable={false}/>}
   <img key={`c${current.id}`} className={`hero-banner-img${prev!==null?' is-in':''}`} src={coverSrc(current)} alt={current.guest?`${current.title}, with ${current.guest}`:current.title} draggable={false}/>
  </div>
 </div>;
}
