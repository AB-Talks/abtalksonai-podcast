import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {ArrowUp,ArrowUpRight,Check,Copy,Instagram,Linkedin,Menu,Play,Podcast,X,House,Clapperboard,Users,Ellipsis,Youtube} from 'lucide-react';
import {LearningOutcomes} from './learning-outcomes';
import {VelocityTabs} from './vendor/velocity-tabs';
import {Link,eventSite,routes,usePath} from '../router';
import {coverSrc,portraitSrc,type Episode} from '../episodes';

export const youtube='https://www.youtube.com/@ABTalksOnAI';
export const apple='https://podcasts.apple.com/us/podcast/abtalks/id1846296322';
export const spotify='https://open.spotify.com/show/1FihDecvK4BPIIKyGyDDGv';
/** The Spotify mark, drawn in the current text colour. */
export const SpotifyIcon=(props:{size?:number})=><svg viewBox="0 0 24 24" width={props.size??16} height={props.size??16} fill="currentColor" aria-hidden="true"><path d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Zm4.82 15.15a.65.65 0 0 1-.9.22c-2.46-1.5-5.55-1.84-9.2-1.01a.65.65 0 1 1-.29-1.27c3.99-.91 7.42-.52 10.17 1.16.31.19.41.59.22.9Zm1.28-2.86a.82.82 0 0 1-1.12.27c-2.81-1.73-7.1-2.23-10.43-1.22a.82.82 0 1 1-.47-1.57c3.8-1.15 8.53-.59 11.75 1.39.38.23.5.74.27 1.13Zm.11-2.98C14.84 8.8 9.28 8.61 6.06 9.59a.98.98 0 1 1-.57-1.88c3.7-1.12 9.84-.9 13.72 1.4a.98.98 0 0 1-1 1.69Z"/></svg>;
export const instagram='https://www.instagram.com/abtalksonai/';
export const linkedin='https://www.linkedin.com/in/anil-bajpai/';
/** The show's company page (footer). `linkedin` above is the host's personal profile. */
const companyLinkedin='https://www.linkedin.com/company/abtalks-on-ai';

type Player={play:(episode:Episode)=>void;suggestGuest:()=>void};
export const PlayerContext=createContext<Player>({play:()=>{},suggestGuest:()=>{}});
export const usePlayer=()=>useContext(PlayerContext);

export function Wordmark(){return <span className="wordmark"><img src="/assets/abtalksonai-logo.png" alt="ABTalksOnAI, AI conversations that matter"/></span>}

/** True while the reader is scrolling down. Always false near the top of the page and while the menu is open. */
function useHideOnScroll(locked:boolean){
 const[hidden,setHidden]=useState(false);
 useEffect(()=>{
  if(locked){setHidden(false);return}
  const TOP_ZONE=90,THRESHOLD=10;let last=window.scrollY,frame=0;
  const update=()=>{
   frame=0;const y=Math.max(0,window.scrollY);
   if(y<=TOP_ZONE){setHidden(false);last=y;return}
   // Small movements add up against the last turning point instead of flipping the header.
   if(Math.abs(y-last)<THRESHOLD)return;
   setHidden(y>last);last=y;
  };
  const onScroll=()=>{if(!frame)frame=requestAnimationFrame(update)};
  addEventListener('scroll',onScroll,{passive:true});
  return()=>{removeEventListener('scroll',onScroll);cancelAnimationFrame(frame)};
 },[locked]);
 return hidden;
}

export function SiteHeader(){
 const path=usePath();const[open,setOpen]=useState(false);
 useEffect(()=>setOpen(false),[path]);
 useEffect(()=>{const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};addEventListener('keydown',escape);return()=>removeEventListener('keydown',escape)},[]);
 const hidden=useHideOnScroll(open);
 const[focused,setFocused]=useState(false);
 return <header className={`site-nav${hidden&&!focused?' is-hidden':''}`} onFocus={e=>setFocused(e.target.matches(':focus-visible'))} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false)}}><div className="nav-inner">
  <Link to="/" className="nav-brand" aria-label="ABTalksOnAI home"><Wordmark/></Link>
  <nav className={open?'open':''} aria-label="Main navigation">{routes.map(r=><Link key={r.path} to={r.path} aria-current={path===r.path?'page':undefined}>{r.label}</Link>)}<a href={eventSite}>Event</a></nav>
  <button className="menu-button icon-button" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X size={20}/>:<Menu size={20}/>}</button>
 </div></header>;
}


export function MobileNavigation(){
 const path=usePath();const more=useRef<HTMLDialogElement>(null);const[open,setOpen]=useState(false);
 const extraRoutes=routes.filter(r=>['/the-show','/meet-anil','/campus'].includes(r.path));
 useEffect(()=>{more.current?.close()},[path]);
 useEffect(()=>{const media=matchMedia('(max-width:640px)');const close=()=>{if(!media.matches)more.current?.close()};media.addEventListener('change',close);return()=>media.removeEventListener('change',close)},[]);
 return <>
  <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
   {[{to:'/' as const,label:'Home',Icon:House},{to:'/conversations' as const,label:'Conversations',Icon:Clapperboard},{to:'/guests' as const,label:'Join Us',Icon:Users}].map(({to,label,Icon})=><Link key={to} to={to} aria-current={path===to?'page':undefined}><Icon size={19} strokeWidth={1.7} aria-hidden="true"/><span>{label}</span></Link>)}
   <button type="button" aria-label="More pages" aria-current={extraRoutes.some(r=>r.path===path)?'page':undefined} aria-haspopup="dialog" aria-expanded={open} aria-controls="mobile-more-pages" onClick={()=>{more.current?.showModal();setOpen(true)}}><Ellipsis size={20} aria-hidden="true"/><span>More</span></button>
  </nav>
  <dialog ref={more} id="mobile-more-pages" className="mobile-more-pages" aria-labelledby="mobile-more-title" onClose={()=>setOpen(false)} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)more.current?.close()}}}>
   <div className="mobile-more-heading"><h2 id="mobile-more-title">Explore ABTalksOnAI</h2><button type="button" className="icon-button" aria-label="Close more pages" onClick={()=>more.current?.close()}><X size={18}/></button></div>
   <nav aria-label="More pages">{extraRoutes.map(r=><Link key={r.path} to={r.path} aria-current={path===r.path?'page':undefined} onClick={()=>more.current?.close()}>{r.label}<ArrowUpRight size={17} aria-hidden="true"/></Link>)}<a href={eventSite}>Event<ArrowUpRight size={17} aria-hidden="true"/></a></nav>
  </dialog>
 </>;
}

export function SiteFooter(){
 const path=usePath();
 return <footer className="site-footer"><div className="page-wrap">
  <div className="footer-grid">
   <nav className="footer-col" aria-label="Footer navigation"><h3>Explore</h3>{routes.map(r=><Link key={r.path} to={r.path} aria-current={path===r.path?'page':undefined}>{r.label}</Link>)}</nav>
   <div className="footer-col"><h3>Listen</h3><a href={spotify} target="_blank" rel="noopener"><SpotifyIcon/>Spotify <ArrowUpRight size={12} aria-hidden="true"/></a><a href={apple} target="_blank" rel="noopener"><Podcast aria-hidden="true"/>Apple Podcasts <ArrowUpRight size={12} aria-hidden="true"/></a></div>
   <div className="footer-col"><h3>Follow</h3><a href={youtube} target="_blank" rel="noopener" aria-label="YouTube"><Youtube aria-hidden="true"/>YouTube</a><a href={companyLinkedin} target="_blank" rel="noopener noreferrer" aria-label="ABTalksOnAI on LinkedIn"><Linkedin aria-hidden="true"/>LinkedIn</a><a href={instagram} target="_blank" rel="noopener" aria-label="Instagram"><Instagram aria-hidden="true"/>Instagram</a></div>
   <div className="footer-col footer-brand"><Link to="/" aria-label="Back to ABTalksOnAI home"><Wordmark/></Link><div className="footer-actions"><button type="button" onClick={()=>{scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});document.querySelector<HTMLElement>('main')?.focus({preventScroll:true})}}><ArrowUp size={15} aria-hidden="true"/>Back to top</button></div></div>
  </div>
  <div className="footer-bottom"><span>© 2026 ABTalksOnAI. All rights reserved.</span>
   <div className="footer-help">
   <details><summary>How to use this site</summary><ul>
    <li><strong>Watch:</strong> select any video card to play it here. Press Esc or the close button to leave.</li>
    <li><strong>Find a guest:</strong> search on <Link to="/conversations">Conversations</Link> by name, topic or country.</li>
    <li><strong>Take part:</strong> fill in the form on <Link to="/guests">Join Us</Link>; it writes an email for you to send.</li>
    <li><strong>Contact:</strong> <a href="mailto:abtalks.podcast@gmail.com">abtalks.podcast@gmail.com</a></li>
   </ul></details>
   </div>
   <span className="footer-credit">A podcast by <strong>ABTalksOnAI</strong></span></div>
 </div></footer>;
}

export function Kicker({children,mark='line'}:{children:ReactNode;mark?:'line'|'plus'|'none'|'dot'}){return <span className={`kicker kicker-${mark}`}>{children}</span>}

// Photography bleeds in from the right and fades into black, as on the home hero.
export function HeroMedia({children,className=''}:{children:ReactNode;className?:string}){return <div className={`page-hero-media ${className}`} aria-hidden="true">{children}</div>}

export function PageHero({kicker,title,subtitle,children,actions,media,className=''}:{kicker:string;title:ReactNode;subtitle?:ReactNode;children?:ReactNode;actions?:ReactNode;media?:ReactNode;className?:string}){
 return <section className={`page-hero ${className}`}>{media}<div className="page-wrap hero-inner">
  <div className="hero-copy"><Kicker>{kicker}</Kicker><h1>{title}</h1>{subtitle&&<p className="hero-subtitle">{subtitle}</p>}{children&&<div className="hero-body">{children}</div>}{actions&&<div className="hero-actions">{actions}</div>}</div>
 </div></section>;
}

export function HostMedia({interactive=false}:{interactive?:boolean}){
 const[colour,setColour]=useState(false);
 if(!interactive)return <HeroMedia className="host-media"><img src={portraitSrc('anil')} alt=""/></HeroMedia>;
 return <div className="page-hero-media host-media host-colour-media"><button type="button" className={colour?'is-colour':''} aria-label="Show Anil Bajpai portrait in colour" aria-pressed={colour} onClick={()=>setColour(v=>!v)}><img src="/assets/anil-story-portrait.webp" alt="Anil Bajpai, founder of ABTalksOnAI and podcast host"/><span>Hover or tap to see in colour</span></button></div>;
}

export function Signature({className=''}:{className?:string}){return <span className={`signature ${className}`}>Anil Bajpai</span>}

export function CoverButton({episode,label,className=''}:{episode:Episode;label:string;className?:string}){
 const {play}=usePlayer();
 return <button className={`cover-button ${className}`} onClick={()=>play(episode)} aria-label={label}><img src={coverSrc(episode)} alt="" loading="lazy"/><span className="play-disc" aria-hidden="true"><Play size={18} fill="currentColor"/></span></button>;
}

export function CtaBand({title,text,action}:{title:ReactNode;text:ReactNode;action:ReactNode}){
 return <section className="cta-band"><div className="page-wrap cta-inner"><div className="cta-copy"><Kicker>Join the conversation</Kicker><h2>{title}</h2><p>{text}</p></div>{action}</div></section>;
}

/** The YouTube player with a visible loading state, and a way forward if it never arrives. */
function VideoFrame({id,title}:{id:string;title:string}){
 const[ready,setReady]=useState(false);const[slow,setSlow]=useState(false);const[attempt,setAttempt]=useState(0);
 useEffect(()=>{setSlow(false);const t=setTimeout(()=>setSlow(true),8000);return()=>clearTimeout(t)},[attempt]);
 return <div className={`video-frame${ready?'':' is-loading'}`}>
  {!ready&&<div className="video-loading" role="status"><span className="spinner" aria-hidden="true"/>
   {slow?<><p>The video is taking a while, possibly because of a slow or blocked connection. Try again, or <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener">watch it on YouTube</a>.</p><button type="button" onClick={()=>setAttempt(a=>a+1)}>Try again</button></>:<p>Loading video…</p>}
  </div>}
  <iframe key={attempt} onLoad={()=>setReady(true)} src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>
 </div>;
}

export function PlayerDialog({episode,onClose}:{episode:Episode|null;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);const[view,setView]=useState('watch');const[copied,setCopied]=useState(false);const[shareFailed,setShareFailed]=useState(false);
 useEffect(()=>{if(episode){setView('watch');setCopied(false);setShareFailed(false);dialog.current?.showModal()}else dialog.current?.close()},[episode]);
 return <dialog ref={dialog} className="player-dialog" onClose={onClose} onClick={e=>{if(e.target!==e.currentTarget)return;const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose()}} aria-labelledby="player-title">
 {episode&&<><div className="dialog-heading"><div><span className="micro-label">{episode.guest?`IN CONVERSATION WITH ${episode.guest.toUpperCase()}`:'ABTalksOnAI / FULL CONVERSATION'}</span><h2 id="player-title">{episode.title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close episode"><X size={20}/></button></div>
 <VelocityTabs className="episode-view-tabs" aria-label="Episode view" value={view} onValueChange={setView} tabs={[{value:'watch',label:episode.audioUrl?'Listen':'Watch'},{value:'notes',label:'Episode notes'},{value:'learn',label:'What you\u2019ll learn'}]}/>
 {view==='learn'?<LearningOutcomes episode={episode}/>:view==='watch'?episode.audioUrl?<div className="audio-conversation"><img src={coverSrc(episode)} alt={episode.portrait?episode.guest:'ABTalksOnAI audio archive'}/><div><span className="kicker kicker-none">A conversation with {episode.guest}</span><p>{episode.summary}</p><audio controls preload="none" src={episode.audioUrl}>Your browser does not support audio playback.</audio><small>Full podcast audio{episode.duration&&` · ${episode.duration}`}</small></div></div>:<VideoFrame key={episode.id} id={episode.id} title={episode.title}/>:<div className="episode-notes"><span className="topic-tag">{episode.topic}{episode.duration&&` · ${episode.duration}`}</span><h3>{episode.guest?`${episode.guest} with Anil Bajpai`:'Hosted by Anil Bajpai'}</h3><p>{episode.summary}</p><p>{episode.audioUrl?'Listen to the full conversation using the audio player, or open the podcast on its original platform.':'For the full conversation and any available chapters, visit the episode on YouTube.'}</p>{episode.publishedAt&&<p className="episode-published">Published {new Date(episode.publishedAt).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}</p>}{episode.sourceUrl&&<a className="text-link" href={episode.sourceUrl} target="_blank" rel="noopener">Official episode source <ArrowUpRight size={15}/></a>}</div>}
 <div className="player-bottom"><span>{episode.duration&&`${episode.duration} · `}Full conversation</span><button type="button" className="text-link episode-share" onClick={async()=>{try{const url=new URL(location.href);url.searchParams.set('episode',episode.id);await navigator.clipboard.writeText(url.href);setCopied(true);setShareFailed(false)}catch{setShareFailed(true)}}}>{copied?<Check size={15}/>:<Copy size={15}/>} {copied?'Link copied':'Copy episode link'}</button><span className="sr-only" role="status">{copied?'Episode link copied':shareFailed?'Copy the episode URL from your address bar':''}</span>{shareFailed&&<small>Copy the link from your address bar.</small>}<a href={episode.episodeUrl||`https://www.youtube.com/watch?v=${episode.id}`} target="_blank" rel="noopener">{episode.audioUrl?'Open podcast':'Open on YouTube'} <ArrowUpRight size={15}/></a></div></>}
 </dialog>;
}

export function GuestForm({open,onClose}:{open:boolean;onClose:()=>void}){
 const d=useRef<HTMLDialogElement>(null);const[state,setState]=useState<'idle'|'sending'|'sent'>('idle');const[error,setError]=useState('');
 useEffect(()=>{if(open){setState('idle');setError('');d.current?.showModal()}else d.current?.close()},[open]);
 const submit=async(e:React.FormEvent<HTMLFormElement>)=>{
  e.preventDefault();if(state==='sending')return;
  const f=Object.fromEntries(new FormData(e.currentTarget));setState('sending');setError('');
  try{
   const r=await fetch('/api/guest/suggest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(f)});
   const j=await r.json().catch(()=>({}));
   if(!r.ok)throw new Error(j.error||'Could not send right now.');
   setState('sent');
  }catch(err){setState('idle');setError(err instanceof Error?err.message:'Could not send right now.')}
 };
 return <dialog className="guest-dialog" ref={d} onClose={onClose} aria-labelledby="suggest-title"><div className="dialog-heading"><h2 id="suggest-title">Who should we talk to?</h2><button className="icon-button" onClick={onClose} aria-label="Close guest suggestion"><X size={20}/></button></div>{state==='sent'?<div className="form-feedback" role="status"><p><Check size={16}/> Thank you. Your suggestion has reached the team, and a confirmation is on its way to your email.</p><button type="button" className="btn btn-gold" onClick={onClose}>Close</button></div>:<><p>A person, an idea, a different perspective. Tell us why their story belongs here.</p><form onSubmit={submit}><label>Your name<input name="name" required maxLength={100} autoComplete="name"/></label><label>Your email<input name="email" type="email" required maxLength={120} autoComplete="email"/></label><label>Guest name<input name="guest" required maxLength={100}/></label><label>What would you like us to explore?<textarea name="reason" required rows={4} minLength={10} maxLength={2000}/></label><input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{position:'absolute',left:'-9999px',width:1,height:1,opacity:0}}/><button className="btn btn-gold" type="submit" disabled={state==='sending'}>{state==='sending'?'Sending…':'Send suggestion'} <ArrowUpRight size={16}/></button>{error?<small role="alert">{error} You can also write to <a href="mailto:team@abtalks.in">team@abtalks.in</a>.</small>:<small>We read every suggestion. You will get a confirmation by email.</small>}</form></>}</dialog>;
}
