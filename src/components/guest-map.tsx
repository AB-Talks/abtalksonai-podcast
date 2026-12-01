import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Home,X} from 'lucide-react';
import {type GlobeLocation,type Nation} from '../globe-data';
import {landmarks} from '../landmarks';

// public/assets/world-map.svg is an equirectangular world from latitude 84 to -58.
const LAT_TOP=84,LAT_SPAN=142;
// The part of the world in view: every guest location sits inside these longitudes.
const LON_LEFT=-138,LON_SPAN=244,LAT_CENTRE=30;

/**
 * Where each photo sits relative to its true location (px on a 700px-wide map). The small gold dot
 * marks the exact coordinates; the offset only stops neighbouring countries' photos covering each other.
 */
const OFFSETS:Record<string,[number,number]>={
 'United States':[4,-66],'United Kingdom':[-52,-62],'Germany':[28,-78],'Israel':[-54,60],'UAE':[0,82],'India':[40,44],
};

type Point={x:number;y:number};
type Props={nations:Nation[];home:GlobeLocation;selected:string|null;visible:boolean;onSelectNation:(name:string)=>void;onSelectHome:()=>void};

/** The recorded location with the most conversations stands for its country. */
const anchorOf=(n:Nation)=>n.locations.reduce((a,b)=>b.episodes.length>a.episodes.length?b:a);

function arc(a:Point,b:Point){
 const distance=Math.hypot(b.x-a.x,b.y-a.y);
 return `M${a.x} ${a.y} Q${(a.x+b.x)/2} ${Math.min(a.y,b.y)-distance*0.22} ${b.x} ${b.y}`;
}

/** Flat world map with a photo pin per country, curved lines from home, and a card for the chosen pin. */
export function GuestMap({nations,home,selected,visible,onSelectNation,onSelectHome}:Props){
 const stage=useRef<HTMLDivElement>(null);
 const card=useRef<HTMLDivElement>(null);
 const [size,setSize]=useState({w:0,h:0});
 /** 'home', a country name, or null when the card is closed. */
 const [open,setOpen]=useState<string|null>(null);
 const [closing,setClosing]=useState(false);
 const closeTimer=useRef(0);
 /** Lets the card fade out before it is removed. */
 const close=()=>{setClosing(true);clearTimeout(closeTimer.current);closeTimer.current=window.setTimeout(()=>{setOpen(null);setClosing(false)},180)};
 useEffect(()=>()=>clearTimeout(closeTimer.current),[]);

 useEffect(()=>{
  const el=stage.current;if(!el)return;
  const measure=()=>setSize({w:el.clientWidth,h:el.clientHeight});
  measure();const ro=new ResizeObserver(measure);ro.observe(el);return()=>ro.disconnect();
 },[]);
 // A filter or search choice elsewhere closes a card that no longer matches.
 useEffect(()=>setOpen(o=>o&&o!=='home'&&o!==selected?null:o==='home'&&selected?null:o),[selected]);
 useEffect(()=>{
  if(!open)return;
  const outside=(e:PointerEvent)=>{const t=e.target as Element;if(!card.current?.contains(t)&&!t.closest('.gm-pin'))close()};
  const escape=(e:KeyboardEvent)=>{if(e.key!=='Escape')return;stage.current?.querySelector<HTMLElement>(`.gm-pin[data-key="${open}"]`)?.focus();close()};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)};
 },[open]);

 const {w,h}=size;
 const scale=w/LON_SPAN;
 const project=(lat:number,lon:number):Point=>({x:+((lon-LON_LEFT)*scale).toFixed(1),y:+(h/2+(LAT_CENTRE-lat)*scale).toFixed(1)});
 const pin=w<340?32:w<480?38:w<520?42:50;
 const k=Math.max(0.74,Math.min(1.1,w/700));
 const clampTo=(v:number,max:number)=>Math.max(pin/2+3,Math.min(max-pin/2-3,v));
 const homePoint=project(home.lat,home.lon);
 const pins=nations.map(n=>{
  const at=anchorOf(n),anchor=project(at.lat,at.lon),[dx,dy]=OFFSETS[n.name]||[0,-60];
  return {nation:n,anchor,photo:{x:clampTo(anchor.x+dx*k,w),y:clampTo(anchor.y+dy*k,h)}};
 });

 const choose=(key:string)=>{clearTimeout(closeTimer.current);setClosing(false);if(key==='home')onSelectHome();else onSelectNation(key);setOpen(key)};
 const openNation=open&&open!=='home'?nations.find(n=>n.name===open):undefined;
 const openPoint=openNation?pins.find(p=>p.nation.name===open)!.photo:homePoint;
 const photo=openNation?landmarks[openNation.name]:undefined;
 // Small maps show the card as a sheet over the page; larger ones float it in the empty lower-left corner.
 const sheet=w<560;
 const popup=open?<div className={`gm-card${sheet?' is-sheet':''}${closing?' is-closing':''}`} ref={card} role="dialog" aria-label={openNation?`Guests from ${openNation.name}`:'Home of ABTalksOnAI'}>
    <button type="button" className="gm-close" aria-label="Close" onClick={close}><X size={16} aria-hidden="true"/></button>
    {openNation?<>
     {photo&&<figure><img src={photo.image} alt={photo.name} style={{objectPosition:photo.focus}}/>
      <figcaption>Photo: <a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.artist}, {photo.license}</a></figcaption></figure>}
     <div className="gm-card-body">
      <h4>{openNation.name}</h4>
      <p className="gm-count">{openNation.guests.length} {openNation.guests.length===1?'guest':'guests'}</p>
      <p>{photo&&`Pictured: ${photo.name}. `}Our guests based here appear in {openNation.episodes.length} {openNation.episodes.length===1?'conversation':'conversations'}.</p>
      <ul>{openNation.guests.map(g=><li key={g}>{g}</li>)}</ul>
     </div>
    </>:<div className="gm-card-body gm-card-home">
     <span className="gm-home-badge" aria-hidden="true"><Home size={18}/></span>
     <h4>Frisco, USA · Home</h4>
     <p className="gm-count">Home of ABTalksOnAI</p>
     <p>The connection lines start here. Explore the global locations where our guests are based.</p>
    </div>}
   </div>:null;

 return <div className={`gm${visible?' is-in':''}${selected?' has-selection':''}`}>
  <div className="gm-stage" ref={stage} role="group" aria-label="World map of where guests are based">
   {w>0&&<>
    <img className="gm-world" loading="lazy" decoding="async" src="/assets/world-map.svg" alt="" aria-hidden="true" draggable={false} style={{left:(-180-LON_LEFT)*scale,top:h/2+(LAT_CENTRE-LAT_TOP)*scale,width:360*scale,height:LAT_SPAN*scale}}/>
    <svg className="gm-lines" width={w} height={h} aria-hidden="true">
     {pins.map((p,i)=><path key={p.nation.name} className={`gm-line${selected===p.nation.name?' is-on':selected?' is-dim':''}`} d={arc(homePoint,p.anchor)} pathLength={1} style={{transitionDelay:`${0.15*i}s`}}/>)}
     {pins.map(p=><g key={p.nation.name}><line className="gm-stem" x1={p.anchor.x} y1={p.anchor.y} x2={p.photo.x} y2={p.photo.y}/><circle className="gm-dot" cx={p.anchor.x} cy={p.anchor.y} r={3.5}/></g>)}
     {nations.find(n=>n.name===selected)?.locations.map(l=>{const q=project(l.lat,l.lon);return <circle key={l.id} className="gm-dot gm-dot-place" cx={q.x} cy={q.y} r={3}/>})}
    </svg>
    <button type="button" className={`gm-pin gm-home${selected?'':' is-selected'}`} data-key="home" style={{left:homePoint.x,top:homePoint.y,width:pin<44?30:pin+4,height:pin<44?30:pin+4}} aria-label="Home of ABTalksOnAI" aria-expanded={open==='home'} onClick={()=>choose('home')}><span><Home size={pin<44?14:20} aria-hidden="true"/></span></button>
    {pins.map(p=>{const mark=landmarks[p.nation.name];return <button key={p.nation.name} type="button" className={`gm-pin gm-photo${selected===p.nation.name?' is-selected':''}`} data-key={p.nation.name} style={{left:p.photo.x,top:p.photo.y,width:pin,height:pin}} aria-label={`Guests from ${p.nation.name}`} aria-expanded={open===p.nation.name} onClick={()=>choose(p.nation.name)}>
     {mark?<img src={mark.image} alt="" loading="lazy" decoding="async" style={{objectPosition:mark.focus}} draggable={false}/>:<span aria-hidden="true"/>}
    </button>})}
   </>}
   {popup&&!sheet&&popup}
  </div>
  {popup&&sheet&&createPortal(popup,document.body)}
 </div>;
}
