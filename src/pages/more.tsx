import {ArrowUpRight,Play} from 'lucide-react';
import {episodes,portraitSrc} from '../episodes';
import {useEpisodeCatalogue} from '../episode-feed';
import {GuestDirectory} from '../components/guest-directory';
import {guestDirectory} from '../guests';
import {StoryJourney,CampusWorkshop} from '../components/story-and-campus';
import {GuestCarousel} from '../components/guest-carousel';
import {GuestCollage} from '../components/guest-collage';
import {HostJourney} from '../components/host-journey';
import {HostQuote} from '../components/host-quote';
import {PhotoWindow} from '../components/photo-window';
import {CampusEnquiryButton} from '../components/campus-enquiry';
import {CtaBand,HeroMedia,HostMedia,Kicker,PageHero,linkedin,usePlayer} from '../components/site';
import {AdaptiveCopy,MobileSummary} from '../components/mobile-copy';
import {SubscribeBand} from './show';

// The hero mixes in guests who do not have a card below, so it does not repeat the grid.
const mosaicGuests=['kevin','pranav','stefano','kathrin','manish','sunil','shlok','navisha'];

export function GuestsPage(){
 const {play,suggestGuest}=usePlayer();
 return <>
  <PageHero kicker="Our guests" media={<HeroMedia className="guest-collage"><GuestCollage names={mosaicGuests}/></HeroMedia>} className="guests-hero" title={<>Meet the people<br/>behind the <em>ideas.</em></>}><p><AdaptiveCopy mobile="Founders, investors and AI practitioners.">Founders. Investors. Practitioners. Every voice brings a different perspective.</AdaptiveCopy></p></PageHero>
  <section className="page-wrap guests-page guests-search-first">
   <GuestDirectory/>
   <GuestCarousel/>
  </section>
  <CtaBand title="Who should we talk to next?" text="A story worth sharing. A question worth asking. Tell us who you’d like to hear from." action={<button className="btn btn-gold" onClick={suggestGuest}>Suggest a guest <ArrowUpRight size={15}/></button>}/>
 </>;
}

export function HostPage(){
 const {latestEpisode}=useEpisodeCatalogue();
 const {play}=usePlayer();
 return <>
  <section className="page-hero host-page-hero" aria-labelledby="host-page-title">
   <div className="host-page-heading"><Kicker>Meet the host</Kicker><h1 id="host-page-title">Anil Bajpai.<br/>Always <em>curious.</em></h1><p className="host-short-intro"><AdaptiveCopy mobile="Founder of ABTalksOnAI. Your host for conversations about AI and work.">Founder of ABTalksOnAI. Exploring AI, leadership and careers through thoughtful conversations.</AdaptiveCopy></p><a className="btn btn-gold host-intro-cta" href={linkedin} target="_blank" rel="noopener">Connect on LinkedIn <ArrowUpRight size={15}/></a></div>
   <HostMedia interactive/>
   <div className="host-page-biography"><MobileSummary label="More about Anil"><div className="hero-body"><p>Anil Bajpai is the founder of ABTalksOnAI and your host. He brings his experience in enterprise technology to conversations about AI, leadership and careers.</p><p>His curiosity connects big ideas with everyday decisions: how we work, what we build and where we go next. Every conversation is a chance to learn from someone who sees the world differently.</p></div></MobileSummary>
    <div className="hero-actions"><button className="btn btn-quiet" onClick={()=>play(latestEpisode)}><Play size={13} fill="currentColor"/> Watch the latest episode</button></div>
   </div>
  </section>
  <HostQuote/>
  <HostJourney/>
  <SubscribeBand/>
 </>;
}

export function CampusPage(){
 return <>
  <PageHero className="campus-page-hero" kicker="Campus" media={<HeroMedia><img src="/assets/studio-hero.jpg" alt=""/></HeroMedia>} title={<>Beyond the microphone,<br/><em>into the classroom.</em></>} actions={<CampusEnquiryButton className="btn btn-gold" iconSize={15}/>}>
   <p><AdaptiveCopy mobile="Practical AI workshops, challenges and ViCodathon for students.">The questions raised on the podcast became a reason to build together: challenges, workshops and ViCodathon, connecting what industry needs with what students can do next.</AdaptiveCopy></p>
  </PageHero>
  <StoryJourney/>
  <PhotoWindow src="/assets/campus-vicodathon-stage.webp" position="55% 5%"/>
  <CampusWorkshop/>
 </>;
}
