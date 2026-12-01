import {useHeroMotion} from './use-hero-motion';

/** Full-width studio photo that scrolls more slowly than the page, using the homepage hero's motion. */
export function StudioParallax(){
 const section=useHeroMotion({centred:true});
 return <section className="studio-px join-reveal" ref={section} aria-label="Our podcast studio">
  <img src="/assets/podcast-studio.jpg" alt="Podcast studio with two blue chairs, two microphones, a round table and a lamp against a wooden wall" width="1448" height="1086" loading="lazy" decoding="async"/>
 </section>;
}
