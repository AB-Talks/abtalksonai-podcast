import {useEffect,useRef,useState} from 'react';
import {Headset} from 'lucide-react';

const MAIL='mailto:abtalks.podcast@gmail.com?subject=Podcast%20Collaboration%20-%20ABTalksOnAI';
const TOP_ZONE=80;    // always visible near the top of the page
const MIN_MOVE=8;     // ignore tiny scroll movements so the icon doesn't flicker

/** The one floating "Podcast Connect" button. It hides while scrolling down and returns when scrolling up. */
export function FloatingConnect(){
 const [visible,setVisible]=useState(true);
 const last=useRef(0);
 const frame=useRef(0);
 const root=useRef<HTMLAnchorElement>(null);

 useEffect(()=>{
  last.current=window.scrollY;
  const update=()=>{
   frame.current=0;
   const y=window.scrollY;const dy=y-last.current;
   if(y<=TOP_ZONE){setVisible(true);last.current=y;return}
   if(Math.abs(dy)<MIN_MOVE)return;
   // Keep it available for keyboard users who are focused on it.
   setVisible(dy<0||root.current?.contains(document.activeElement)===true);
   last.current=y;
  };
  const onScroll=()=>{if(!frame.current)frame.current=requestAnimationFrame(update)};
  window.addEventListener('scroll',onScroll,{passive:true});
  return()=>{window.removeEventListener('scroll',onScroll);if(frame.current)cancelAnimationFrame(frame.current)};
 },[]);

 return <a ref={root} className={`pc-fab${visible?'':' is-hidden'}`} href={MAIL} aria-label="Connect with ABTalksOnAI" tabIndex={visible?0:-1} aria-hidden={visible?undefined:true}>
   <Headset className="pc-icon" aria-hidden="true"/>
  <span className="pc-tip" role="tooltip">Podcast Connect</span>
 </a>;
}
