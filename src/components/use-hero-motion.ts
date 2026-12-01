import {useEffect,useRef} from 'react';

/**
 * Publishes the hero's scroll position as CSS variables (`--hs` in pixels, `--hp` from 0 to 1) so the
 * stylesheet can move the layers with transforms. It only listens while the hero is on screen, writes at
 * most once per frame, and does nothing with reduced motion. Phones get no variables: they only fade the
 * scroll cue, and their background drift is pure CSS.
 *
 * With `centred`, for a section further down a page, `--hs` is instead the distance scrolled past the point
 * where the section sits in the middle of the screen (negative before it, positive after).
 */
export function useHeroMotion({centred=false}:{centred?:boolean}={}){
 const hero=useRef<HTMLElement>(null);
 useEffect(()=>{
  const el=hero.current;if(!el)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const phone=matchMedia('(max-width: 767px)');
  const desktop=matchMedia('(min-width: 1001px)');
  const cue=el.querySelector<HTMLElement>('.hero-scroll');
  let frame=0,listening=false;
  const update=()=>{
   frame=0;
   const y=Math.max(0,window.scrollY),height=el.offsetHeight||1;
   // Below desktop the cue starts lower on the page, so it fades once it has travelled up the screen.
   const gone=y>120&&(desktop.matches||!cue||cue.getBoundingClientRect().top<innerHeight*.45);
   el.classList.toggle('is-scrolled',gone);
   if(reduced.matches||phone.matches){el.style.removeProperty('--hs');el.style.removeProperty('--hp');return}
   if(centred){
    const box=el.getBoundingClientRect(),reach=(innerHeight+box.height)/2;
    el.style.setProperty('--hs',String(Math.round(Math.max(-reach,Math.min(reach,innerHeight/2-box.top-box.height/2)))));
    return;
   }
   el.style.setProperty('--hs',String(Math.round(Math.min(y,height))));
   el.style.setProperty('--hp',Math.min(1,y/height).toFixed(3));
  };
  const request=()=>{if(!frame)frame=requestAnimationFrame(update)};
  const listen=(on:boolean)=>{
   if(on===listening)return;listening=on;
   if(on)addEventListener('scroll',request,{passive:true});else removeEventListener('scroll',request);
   request();
  };
  const io=new IntersectionObserver(entries=>listen(entries.some(e=>e.isIntersecting)));
  io.observe(el);
  addEventListener('resize',request);reduced.addEventListener('change',request);
  return()=>{io.disconnect();listen(false);cancelAnimationFrame(frame);removeEventListener('resize',request);reduced.removeEventListener('change',request)};
 },[centred]);
 return hero;
}
