import {useEffect,useRef} from 'react';

/**
 * Fades `[data-reveal]` blocks up once as they scroll into view. Content is only hidden once this runs
 * (the `reveal-ready` class), so nothing stays invisible without JavaScript or with reduced motion.
 */
export function useHomeReveal(){
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const el=root.current;if(!el)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return;
  const items=[...el.querySelectorAll<HTMLElement>('[data-reveal]')];
  el.classList.add('reveal-ready');
  const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});
  items.forEach(i=>io.observe(i));
  return()=>{io.disconnect();el.classList.remove('reveal-ready')};
 },[]);
 return root;
}
