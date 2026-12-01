import {useSyncExternalStore} from 'react';
import {Pause,Play} from 'lucide-react';

/** One site-wide "pause motion" choice shared by every self-moving element, remembered on this device. */
const KEY='abtalks-motion-paused';
let paused=(()=>{try{return localStorage.getItem(KEY)==='1'}catch{return false}})();
const listeners=new Set<()=>void>();
const subscribe=(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener)}};

export const useMotionPaused=()=>useSyncExternalStore(subscribe,()=>paused,()=>false);
export function toggleMotion(){
 paused=!paused;
 try{localStorage.setItem(KEY,paused?'1':'0')}catch{}
 listeners.forEach(l=>l());
}

export function MotionToggle({className=''}:{className?:string}){
 const isPaused=useMotionPaused();
 // With reduced motion switched on nothing moves by itself, so there is nothing to pause.
 if(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return null;
 const label=isPaused?'Play motion':'Pause motion';
 return <button type="button" className={`motion-toggle ${className}`} onClick={toggleMotion} title={label} aria-label={label}>
  {isPaused?<Play size={15} aria-hidden="true"/>:<Pause size={15} aria-hidden="true"/>}
 </button>;
}
