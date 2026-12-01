import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {portraitSrc} from '../episodes';

/** Phases of one animation cycle. */
type Phase='enter'|'scatter'|'assemble'|'hold'|'dissolve';

const COLS=4,ROWS=2;
const HOLD_MS=15000;          // the finished collage stays still for 15 seconds
const REVEAL_STEP=220,ASSEMBLE_STEP=90,DISSOLVE_STEP=80;
const REVEAL_MS=900,ASSEMBLE_MS=1100,DISSOLVE_MS=1200;

/**
 * Scattered placements: the centre of each portrait inside the collage area (0 to 1) and a small tilt.
 * Every card uses the same size (SCATTER_SCALE) in every phase, and the slots are spaced so cards never touch.
 */
type Slot={x:number;y:number;r:number};
const SCATTER_SCALE=.62;
const SCATTER_A:Slot[]=[
 {x:.13,y:.25,r:-5},{x:.38,y:.28,r:4},{x:.63,y:.24,r:-3},{x:.88,y:.27,r:5},
 {x:.18,y:.74,r:4},{x:.41,y:.71,r:-5},{x:.64,y:.75,r:3},{x:.87,y:.72,r:-4},
];
const SCATTER_B:Slot[]=[
 {x:.15,y:.72,r:5},{x:.39,y:.26,r:-4},{x:.62,y:.74,r:-5},{x:.86,y:.27,r:3},
 {x:.12,y:.27,r:-3},{x:.37,y:.75,r:4},{x:.64,y:.28,r:5},{x:.89,y:.73,r:-4},
];

function loadAll(urls:string[]){
 // Resolves when every photo has loaded (or failed), but never waits longer than 4 seconds.
 const all=Promise.all(urls.map(u=>new Promise<void>(res=>{const im=new Image();im.onload=im.onerror=()=>res();im.src=u})));
 return Promise.race([all,new Promise<void>(res=>setTimeout(res,4000))]);
}

/** Eight guest portraits scatter in one by one, assemble into a 4 x 2 collage, hold for 15 seconds, dissolve and repeat. */
export function GuestCollage({names}:{names:string[]}){
 const urls=names.map(portraitSrc);
 const reduced=useRef(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 const frame=useRef<HTMLDivElement>(null);
 const [ready,setReady]=useState(false);
 const [phase,setPhase]=useState<Phase>(reduced.current?'hold':'enter');

 // Preload every portrait before the first frame so nothing flickers in.
 useEffect(()=>{let alive=true;loadAll(urls).then(()=>{if(alive)setReady(true)});return()=>{alive=false}},[urls.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps

 // The cycle. Each phase schedules the next; the hold timer starts only once the assembly has finished.
 useEffect(()=>{
  if(!ready||reduced.current)return;
  const n=names.length;let t=0;
  const after=(ms:number,next:Phase)=>{t=window.setTimeout(()=>setPhase(next),ms)};
  if(phase==='enter'){frame.current?.getBoundingClientRect();after(60,'scatter')} // let the hidden starting state paint before animating
  else if(phase==='scatter')after((n-1)*REVEAL_STEP+REVEAL_MS+1100,'assemble');
  else if(phase==='assemble')after((n-1)*ASSEMBLE_STEP+ASSEMBLE_MS,'hold');
  else if(phase==='hold')after(HOLD_MS,'dissolve');
  else after((n-1)*DISSOLVE_STEP+DISSOLVE_MS,'enter');
  return()=>clearTimeout(t);
 },[phase,ready,names.length]);

 const settled=phase==='assemble'||phase==='hold';
 return <div ref={frame} className={`guest-collage-frame${settled?' is-settled':''}`} data-phase={phase}>
  {names.map((name,i)=>{
   const col=i%COLS,row=Math.floor(i/COLS);
   const fx=(col+.5)/COLS,fy=(row+.5)/ROWS; // centre of the final cell
   const slot=phase==='dissolve'?SCATTER_B[i%SCATTER_B.length]:SCATTER_A[i%SCATTER_A.length];
   // Offsets are in percent of the tile's own size (a tile is 1/4 of the width and 1/2 of the height of a 3:2 frame, so every card is 3:4).
   const dx=(slot.x-fx)*COLS*100,dy=(slot.y-fy)*ROWS*100;
   const scattered=`translate(${dx}%,${dy}%) rotate(${slot.r}deg) scale(${SCATTER_SCALE})`;
   let transform='none',opacity=1,delay=0,duration=ASSEMBLE_MS;
   if(phase==='enter'){transform=`translate(${dx}%,${dy+14}%) rotate(${slot.r}deg) scale(${SCATTER_SCALE*.9})`;opacity=0}
   else if(phase==='scatter'){transform=scattered;delay=i*REVEAL_STEP;duration=REVEAL_MS}
   else if(phase==='assemble'){delay=i*ASSEMBLE_STEP}
   else if(phase==='dissolve'){transform=scattered;opacity=0;delay=i*DISSOLVE_STEP;duration=DISSOLVE_MS}
   const style:CSSProperties={left:`${col*100/COLS}%`,top:`${row*100/ROWS}%`,width:`${100/COLS}%`,height:`${100/ROWS}%`,transform,opacity:ready?opacity:0,
    transitionDuration:phase==='enter'?'0s':`${duration}ms`,transitionDelay:phase==='enter'?'0s':`${delay}ms`};
   return <div key={name} className={`guest-collage-tile${settled?' is-settled':''}`} style={style}><img src={urls[i]} alt="" width={600} height={700} draggable={false}/></div>;
  })}
 </div>;
}
