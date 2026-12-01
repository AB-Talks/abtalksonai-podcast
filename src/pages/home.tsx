import {useEffect,useState,type MouseEvent} from 'react';
import {ArrowDown,ArrowRight,Play,ArrowUpRight,Users} from 'lucide-react';
import {useHomeReveal} from '../components/use-home-reveal';
import {useHeroMotion} from '../components/use-hero-motion';
import {useMotionPaused} from '../components/motion-preference';
import {AdaptiveCopy} from '../components/mobile-copy';
import {useEpisodeCatalogue} from '../episode-feed';
import {Link} from '../router';
import {FeaturedVoices} from '../components/featured-voices';
import {GlobalGuests} from '../components/global-guests';
import {HostQuote} from '../components/host-quote';
import {WhatYoullLearn} from '../components/what-youll-learn';
import {CoverButton,Kicker,usePlayer} from '../components/site';

const heroWords=['story','journey','vision'];
function RotatingWord(){
 const [i,setI]=useState(0);
 const paused=useMotionPaused();
 useEffect(()=>{
  if(paused||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const t=setInterval(()=>setI(n=>(n+1)%heroWords.length),2800);
  return()=>clearInterval(t);
 },[paused]);
 return <span className="hero-rotator"><span key={i} className="hero-rotator-word">{heroWords[i]}.</span></span>;
}

export function HomePage(){
 const {play}=usePlayer();const {latestEpisode}=useEpisodeCatalogue(); const featured=latestEpisode;
 const root=useHomeReveal();
 const hero=useHeroMotion();
 const toLatest=()=>document.getElementById('latest')?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
 // Opens the Join Us page at its form; modified clicks (new tab) keep the browser's own behaviour.
 const toJoinForm=(e:MouseEvent)=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();history.pushState(null,'','/guests#join-form');dispatchEvent(new PopStateEvent('popstate'))};
 const summary=featured.summary.split(/\n+/)[0];
 return <div className="home-page" ref={root}>
  <section className="home-hero" ref={hero} aria-labelledby="home-title">
   <div className="home-hero-media" aria-hidden="true"><div className="hero-stage"><img src="/assets/studio-hero.jpg" alt=""/><div className="hero-mic"><img src="/assets/studio-hero.jpg" alt=""/></div></div></div>
   <div className="page-wrap home-hero-inner"><div className="hero-copy">
    <Kicker mark="dot">NEW EPISODE EVERY WEDNESDAY</Kicker>
    <h1 id="home-title"><span className="hero-line">Every leader has a</span><br/><RotatingWord/></h1>
    <p className="home-hero-lede"><AdaptiveCopy mobile="Bringing you closer to the minds behind businesses, breakthroughs and bold ideas.">Bringing you closer to the minds behind businesses, breakthroughs and bold ideas through conversations with leaders across industries.</AdaptiveCopy></p>
    <div className="hero-actions"><button className="latest-pill" onClick={()=>play(featured)} aria-label={`Watch latest episode: ${featured.guest||featured.title}`}><span className="latest-pill-play"><Play size={16} fill="currentColor"/></span><span className="latest-pill-text"><span className="latest-pill-label"><span className="latest-pill-bars" aria-hidden="true"><i/><i/><i/><i/></span>Latest episode</span><strong>{featured.guest||featured.shortTitle||featured.title}</strong></span></button><a className="btn btn-quiet btn-gold-text" href="/guests#join-form" onClick={toJoinForm}><Users size={18} aria-hidden="true"/> Join Us <ArrowRight size={15} aria-hidden="true"/></a></div>
   </div></div>
   <button type="button" className="hero-scroll" onClick={toLatest}><span>Scroll to explore</span><i aria-hidden="true"><ArrowDown size={16}/></i></button>
  </section>

  <section className="featured le" id="latest" aria-labelledby="featured-title">
   <div className="page-wrap le-grid">
    <div className="le-copy" data-reveal>
     <Kicker>Latest episode</Kicker>
     <h2 id="featured-title">{featured.guest?`In Conversation with ${featured.guest}`:'The latest conversation'}</h2>
     <p className="le-title"><AdaptiveCopy mobile={featured.shortTitle||featured.title}>{featured.title}</AdaptiveCopy></p>
     <p className="le-meta">{featured.topic}{featured.duration&&` · ${featured.duration}`}</p>
     <p className="le-summary">{summary}</p>
     <div className="le-actions">
      <button type="button" className="le-watch" onClick={()=>play(featured)}><Play size={15} fill="currentColor" aria-hidden="true"/>{featured.audioUrl?'Listen Now':'Watch Now'}</button>
      <Link to="/conversations" className="text-link">More Episodes <ArrowUpRight size={16}/></Link>
     </div>
    </div>
    <div className="le-media" data-reveal><div className="le-float"><CoverButton className="featured-cover" episode={featured} label={featured.guest?`Play the conversation with ${featured.guest}`:`Play ${featured.title}`}/></div></div>
   </div>
  </section>

  <div data-reveal><WhatYoullLearn/></div>

  <section className="latest page-wrap" aria-labelledby="latest-title">
   <div className="section-head" data-reveal><div><Kicker>Featured conversations</Kicker><h2 id="latest-title">Conversations with Global Leaders</h2></div></div>
   <FeaturedVoices/>
  </section>

  <div data-reveal><HostQuote/></div>

  <GlobalGuests/>

  <section className="cine-cta" aria-labelledby="cine-title">
   <div className="cine-bg" aria-hidden="true"><img src="/assets/studio-hero.jpg" alt="" loading="lazy" decoding="async"/></div>
   <div className="page-wrap cine-copy" data-reveal>
    <h2 id="cine-title"><AdaptiveCopy mobile="Find your next conversation.">Every guest. <em>Every idea.</em><br/>A deeper look at <em>what&rsquo;s next.</em></AdaptiveCopy></h2>
    <Link to="/conversations" className="cine-btn">Explore all episodes <ArrowRight size={16}/></Link>
   </div>
  </section>
 </div>;
}
