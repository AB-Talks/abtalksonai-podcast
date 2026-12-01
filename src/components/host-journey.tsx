import {useEffect,useRef,type CSSProperties} from 'react';

/** `show` is the displayed width; `w`/`h` are the file's own size, so the space is reserved before it loads. */
type Logo={src:string;alt:string;w:number;h:number;show:number;more?:string};
type Role={company:string;title:string;area:string;current?:boolean;logo?:Logo};

/** Anil's career as supplied, current position first. One entry per company; no dates by design. */
const roles:Role[]=[
 {company:'EXL',title:'Vice President',area:'Sales & Delivery',current:true,logo:{src:'/assets/logos/exl.svg',alt:'EXL',w:360,h:134,show:140}},
 {company:'Fidelity International',title:'Technical Specialist',area:'Cloud & Enterprise Technology',logo:{src:'/assets/logos/fidelity.svg',alt:'Fidelity International',w:153,h:48,show:240}},
 {company:'Genpact',title:'Lead Consultant',area:'BPM & Business Consulting',logo:{src:'/assets/logos/genpact.svg',alt:'Genpact',w:173,h:64,show:210}},
 {company:'Infosys + 3 Other Companies',title:'Earlier Technical Roles',area:'Software Development & Banking Solutions',logo:{src:'/assets/logos/infosys.svg',alt:'Infosys',w:400,h:160,show:180,more:'+ 3 Other Companies'}},
];
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));

/**
 * Scroll behaviour for the timeline. Entries reveal once through IntersectionObserver; while the section
 * is on screen, one frame-throttled scroll listener fills the line and moves the background photo.
 * With reduced motion nothing is hidden or moved.
 */
function useTimelineMotion(){
 const root=useRef<HTMLElement>(null);
 useEffect(()=>{
  const el=root.current;if(!el)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return;
  const items=[...el.querySelectorAll<HTMLElement>('.jt-item')];
  const segments=[...el.querySelectorAll<HTMLElement>('.jt-seg')];
  el.classList.add('is-animated');
  const reveal=new IntersectionObserver(entries=>{
   // Entries that arrive together are staggered.
   entries.filter(e=>e.isIntersecting).forEach((e,i)=>{const item=e.target as HTMLElement;item.style.setProperty('--d',`${i*110}ms`);item.classList.add('is-in');reveal.unobserve(item)});
  },{rootMargin:'0px 0px -14% 0px'});
  items.forEach(i=>reveal.observe(i));
  let frame=0,listening=false;
  const update=()=>{
   frame=0;
   const line=innerHeight*.72,box=el.getBoundingClientRect();
   const fills=segments.map(s=>{const r=(s.parentElement as HTMLElement).getBoundingClientRect();return clamp((line-r.top-s.offsetTop)/(s.offsetHeight||1),0,1)});
   segments.forEach((s,i)=>s.style.setProperty('--fill',fills[i].toFixed(3)));
   // For the background photo: pixels scrolled past the section's centred position, and the most that can be.
   const reach=(innerHeight+box.height)/2;
   el.style.setProperty('--reach',`${Math.round(reach)}px`);
   el.style.setProperty('--y',String(Math.round(clamp(innerHeight/2-(box.top+box.height/2),-reach,reach))));
  };
  const request=()=>{if(!frame)frame=requestAnimationFrame(update)};
  const listen=(on:boolean)=>{
   if(on===listening)return;listening=on;
   if(on)addEventListener('scroll',request,{passive:true});else removeEventListener('scroll',request);
   request();
  };
  const visible=new IntersectionObserver(entries=>listen(entries.some(e=>e.isIntersecting)));
  visible.observe(el);addEventListener('resize',request);
  update(); // size the photo layer before it is first seen
  return()=>{reveal.disconnect();visible.disconnect();listen(false);cancelAnimationFrame(frame);removeEventListener('resize',request);el.classList.remove('is-animated')};
 },[]);
 return root;
}

export function HostJourney(){
 const root=useTimelineMotion();
 return <section className="jt" ref={root} aria-labelledby="journey-title">
  <div className="jt-bg" aria-hidden="true"><div className="jt-photo"/></div>
  <div className="page-wrap jt-wrap">
   <header className="jt-head">
    <h2 id="journey-title">A Journey Through Technology, <em>Transformation &amp; AI</em></h2>
    <p>From enterprise technology and business transformation to cloud solutions and AI innovation.</p>
   </header>
   <ol className="jt-list">{roles.map((r,i)=><li key={r.company} className={`jt-item${r.current?' is-current':''}`}>
    {i<roles.length-1&&<span className="jt-seg" aria-hidden="true"/>}
    <div className="jt-card jt-org"><h3 className="jt-brand">{r.logo
     ?<><img className="jt-logo" src={r.logo.src} alt={r.logo.alt} width={r.logo.w} height={r.logo.h} style={{'--w':`${r.logo.show}px`} as CSSProperties} decoding="async"/>{r.logo.more&&<span className="jt-more"> {r.logo.more}</span>}</>
     :r.company}</h3></div>
    <span className="jt-marker" aria-hidden="true"/>
    <div className="jt-card jt-detail">
     <p className="jt-role"><span>{r.title}</span>{r.current&&<em className="jt-badge">Current position</em>}</p>
     <p className="jt-area"><span>Work Area</span><strong>{r.area}</strong></p>
    </div>
   </li>)}</ol>
  </div>
 </section>;
}
