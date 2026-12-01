import {useEffect,useRef} from 'react';
import {Briefcase,Clock,Handshake,Mic,Rocket} from 'lucide-react';
import {Kicker,usePlayer} from '../components/site';
import {GuestCollage} from '../components/guest-collage';
import {ConnectForm} from '../components/connect-form';
import {StudioParallax} from '../components/studio-parallax';
import {JoinGuestStrip} from '../components/join-guest-strip';

/** Guests shown in the animated collage (portrait files in /assets/guests). */
const collageGuests=['kevin','pranav','stefano','kathrin','manish','sunil','shlok','navisha'];
const EMAIL='abtalks.podcast@gmail.com';

const audiences=[
 {Icon:Briefcase,title:'Industry Experts & Thought Leaders',text:'Share your knowledge, experiences and insights to inspire others and shape meaningful conversations.'},
 {Icon:Mic,title:'Podcast Guests & Speakers',text:'Have a story worth sharing? Bring your voice, ideas and unique perspective to a wider audience.'},
 {Icon:Rocket,title:'Entrepreneurs & Innovators',text:'Showcase your journey, share your vision and inspire others with the ideas shaping tomorrow.'},
 {Icon:Handshake,title:'Community & Collaboration Partners',text:'Let’s collaborate on podcasts, events and initiatives that bring people together and create lasting impact.'},
];


const EmailLink=({className}:{className?:string})=><a className={className} href={`mailto:${EMAIL}`}>{EMAIL}</a>;

/** Fades each `.join-reveal` block in once, as it scrolls into view. Shown immediately for reduced motion. */
function useReveal(){
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const el=root.current;if(!el)return;
  const items=[...el.querySelectorAll<HTMLElement>('.join-reveal')];
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window)){items.forEach(i=>i.classList.add('is-in'));return}
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-in');io.unobserve(e.target)}}),{threshold:.15,rootMargin:'0px 0px -6% 0px'});
  items.forEach(i=>io.observe(i));
  return()=>io.disconnect();
 },[]);
 return root;
}

export function JoinPage(){
 const root=useReveal();
 const {suggestGuest}=usePlayer();
 return <div className="join-page" ref={root}>
  <section className="join-hero"><div className="page-wrap join-hero-inner">
   <div className="join-hero-copy">
   <Kicker>Join ABTalksOnAI</Kicker>
   <h1>Be Part of Conversations That Create <em>Impact.</em></h1>
   <p>At ABTalksOnAI, we bring together leaders, entrepreneurs and innovators to share ideas, experiences and perspectives shaping the future.</p>
   <p>Whether you&rsquo;re an industry expert, aspiring professional, entrepreneur or potential collaborator, we&rsquo;d love to connect.</p>
   <p className="join-hero-closing">Have a story to share? Let&rsquo;s start a conversation.</p>
   </div>
   <div className="join-collage"><GuestCollage names={collageGuests}/></div>
  </div></section>

  <section className="join-section" aria-labelledby="join-who"><div className="page-wrap">
   <header className="join-head join-reveal"><h2 id="join-who">Let&rsquo;s Create Something Meaningful Together.</h2></header>
   <ul className="join-cards">{audiences.map(({Icon,title,text})=><li key={title} className="join-card join-reveal"><span className="join-icon"><Icon size={22} strokeWidth={1.6} aria-hidden="true"/></span><h3>{title}</h3><p>{text}</p></li>)}</ul>
  </div></section>

  <StudioParallax/>

  <section className="join-section" id="join-form" aria-labelledby="join-start"><div className="page-wrap join-start">
   <header className="join-head join-reveal"><h2 id="join-start">How to Get Started</h2><p>Interested in joining or collaborating with ABTalksOnAI? Fill in the details below and our team will get in touch.</p></header>
   <ConnectForm/>
   <p className="join-email">Prefer to write yourself? Email us at <EmailLink/></p>
   <p className="join-email join-suggest">Know someone we should talk to? <button type="button" onClick={suggestGuest}>Suggest a guest</button></p>
   <div className="join-response join-reveal" role="note">
    <Clock size={20} strokeWidth={1.7} aria-hidden="true"/>
    <div><strong>Response Time: Within 24 Hours</strong><p>Once we receive your details, our team will review them and get back to you within 24 hours on the mobile number or LinkedIn profile you shared.</p></div>
   </div>
  </div></section>

  <section className="join-closing"><div className="page-wrap join-reveal">
   <JoinGuestStrip/>
   <strong>ABTalksOnAI &ndash; A Conversation That Can Impact Millions.</strong>
  </div></section>
 </div>;
}
