import {useEffect,useState} from 'react';

const INTRO_MS=3000;
const SEEN_KEY='abtalks-intro-seen';

const alreadySeen=()=>{try{return sessionStorage.getItem(SEEN_KEY)==='1'}catch{return false}};

/**
 * Intro shown once per visit: the AB TALKS logo (microphone and name, without the tagline) is revealed
 * on a dark studio backdrop, then the screen fades into the site after about 3 seconds.
 */
export function IntroSplash(){
 const [phase,setPhase]=useState<'play'|'fade'|'done'>(()=>alreadySeen()||matchMedia('(prefers-reduced-motion: reduce)').matches?'done':'play');

 useEffect(()=>{
  if(phase!=='play')return;
  document.documentElement.style.overflow='hidden';
  const t=setTimeout(()=>setPhase(p=>{if(p!=='play')return p;try{sessionStorage.setItem(SEEN_KEY,'1')}catch{}return 'fade'}),INTRO_MS);
  return()=>{clearTimeout(t);document.documentElement.style.overflow=''};
 },[phase]);
 const skip=()=>{try{sessionStorage.setItem(SEEN_KEY,'1')}catch{}document.documentElement.style.overflow='';setPhase('done')};
 useEffect(()=>{
  if(phase!=='play')return;
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')skip()};addEventListener('keydown',key);return()=>removeEventListener('keydown',key);
 },[phase]);
 useEffect(()=>{if(phase!=='fade')return;const t=setTimeout(()=>setPhase('done'),450);return()=>clearTimeout(t)},[phase]);

 if(phase==='done')return null;
 return <div className={`intro-splash ${phase==='fade'?'is-leaving':''}`} >
  <div className="intro-glow" aria-hidden="true"><div className="intro-logo"><img src="/assets/abtalksonai-logo.png" alt="" width="820" height="259" decoding="async"/></div></div>
  <button type="button" className="intro-skip" onClick={skip}>Skip intro</button>
 </div>;
}
