import {collections} from '../collections';
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,ChevronDown,Play,Search,X} from 'lucide-react';
import {coverSrc} from '../episodes';
import {featuredGuests} from '../featured-guests';
import {useEpisodeCatalogue} from '../episode-feed';
import {Kicker,usePlayer} from '../components/site';
import {HeroBanner} from '../components/hero-banner';
import {useHeroMotion} from '../components/use-hero-motion';
import {SocialBadge} from '../components/linkedin-badge';
import {socialLinksFor} from '../guest-linkedin';
import {guestFlag} from '../guest-country';

const filters=[{value:'',label:'All'},{value:'Human stories',label:'Human stories'},{value:'AI & work',label:'AI & work'},{value:'Startups',label:'Startups & investing'},{value:'From the archive',label:'Archive'},{value:'New releases',label:'New releases'}];
const sorts={featured:'Featured guests',latest:'Latest first',shortest:'Shortest first',longest:'Longest first'};
const minutes=(duration:string)=>parseInt(duration,10)||0;
/** New releases also lists any episode published in the last 30 days, whatever its topic. */
const RECENT_DAYS=30;
const isRecent=(e:{publishedAt?:string})=>{const t=Date.parse(e.publishedAt||'');return Number.isFinite(t)&&Date.now()-t<=RECENT_DAYS*864e5};
/** Conversation order for the default "Featured guests" view; everything else follows as before. */
const featuredIds=featuredGuests.flatMap(g=>g.episodeId?[g.episodeId]:[]);
/** Used only where an episode record has no guest name of its own. */
const featuredName=(id:string)=>featuredGuests.find(g=>g.episodeId===id)?.name??'';
const featuredRank=(id:string)=>{const i=featuredIds.indexOf(id);return i<0?featuredIds.length:i};
/** How many conversations show before "View more". */
const INITIAL_COUNT=8;
const collectionOf=(key:string|null)=>key&&Object.hasOwn(collections,key)?key:'';
export function ConversationsPage(){
 const hero=useHeroMotion();
 const {archiveEpisodes,episodes}=useEpisodeCatalogue();
 const featured=episodes.filter(e=>!e.audioUrl);const {play}=usePlayer();const results=useRef<HTMLDivElement>(null);
 const params=new URLSearchParams(location.search);
 const[collection,setCollection]=useState(collectionOf(params.get('collection')));const[topic,setTopic]=useState(params.get('topic')||'');const[query,setQuery]=useState(params.get('q')||'');const[sort,setSort]=useState<keyof typeof sorts>(Object.hasOwn(sorts,params.get('sort')||'')?params.get('sort') as keyof typeof sorts:'featured');
 useEffect(()=>{const sync=()=>{const p=new URLSearchParams(location.search);setCollection(collectionOf(p.get('collection')));setTopic(p.get('topic')||'');setQuery(p.get('q')||'');setSort(Object.hasOwn(sorts,p.get('sort')||'')?p.get('sort') as keyof typeof sorts:'featured')};addEventListener('popstate',sync);return()=>removeEventListener('popstate',sync)},[]);
 function update(key:string,value:string){const url=new URL(location.href);if(value)url.searchParams.set(key,value);else url.searchParams.delete(key);history.replaceState(null,'',url)}
 const q=query.trim().toLowerCase();
 const picked=collection?collections[collection]:null;
 const pool=picked?picked.items.flatMap(i=>{const e=archiveEpisodes.find(x=>x.id===i.id);return e?[{...e,guest:i.guest,title:i.title||e.title}]:[]}):archiveEpisodes;
 const [expanded,setExpanded]=useState(false);
 const list=pool.filter(e=>(picked||!topic||e.topic===topic||(topic==='New releases'&&isRecent(e)))&&`${e.title} ${e.guest} ${e.terms} ${e.topic} ${guestFlag(e.id,e.guest)?.country??''}`.toLowerCase().includes(q));
 if(topic==='New releases'&&(sort==='latest'||sort==='featured'))list.sort((a,b)=>Date.parse(b.publishedAt||'')-Date.parse(a.publishedAt||'')||0);
 else if(sort==='featured'&&!picked)list.sort((a,b)=>featuredRank(a.id)-featuredRank(b.id));
 if(sort==='shortest'||sort==='longest')list.sort((a,b)=>{if(!a.duration)return 1;if(!b.duration)return -1;return sort==='shortest'?minutes(a.duration)-minutes(b.duration):minutes(b.duration)-minutes(a.duration)});
 // Any change to the filter, search or sort starts again from the short list.
 useEffect(()=>{setExpanded(false)},[topic,query,sort,collection]);
 // The default view opens with every featured guest showing.
 const initial=sort==='featured'&&!picked&&!topic&&!q?featuredIds.length:INITIAL_COUNT;
 const visible=expanded?list:list.slice(0,initial);
 const canExpand=list.length>initial;
 const toggleMore=()=>{if(expanded){setExpanded(false);results.current?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})}else setExpanded(true)};
 const searchBox=useRef<HTMLInputElement>(null);
 // "/" jumps to search, unless the visitor is already typing or a dialog is open.
 useEffect(()=>{
  const slash=(e:KeyboardEvent)=>{if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey||(e.target as HTMLElement).closest('input,textarea,select,dialog'))return;e.preventDefault();searchBox.current?.focus()};
  addEventListener('keydown',slash);return()=>removeEventListener('keydown',slash);
 },[]);
 const filtered=Boolean(collection||topic||query||sort!=='featured');
 const clearAll=()=>{reset();setSort('featured');update('sort','')};
 const reset=()=>{setCollection('');setTopic('');setQuery('');update('collection','');update('topic','');update('q','')};
 return <>
  <section className="page-hero library-hero" ref={hero}>
   <div className="library-bg" aria-hidden="true"><div className="hero-stage"><img src="/assets/studio-hero.jpg" alt=""/><div className="hero-mic"><img src="/assets/studio-hero.jpg" alt=""/></div></div></div>
   <div className="page-hero-media hero-banner"><HeroBanner episodes={featured}/></div><div className="page-wrap hero-inner"><div className="hero-copy">
   <Kicker>The conversations</Kicker><h1>Find your next conversation.</h1><div className="hero-body"><p>Explore the video archive by guest, topic or question.</p></div>
   <form className="search-field" role="search" onSubmit={e=>{e.preventDefault();results.current?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'})}}><Search size={18}/><input ref={searchBox} type="search" maxLength={80} value={query} onChange={e=>{setQuery(e.target.value);update('q',e.target.value)}} placeholder="Search guest, topic or country" aria-label="Search conversations"/>{query&&<button type="button" className="field-clear" onClick={()=>{setQuery('');update('q','')}} aria-label="Clear search"><X size={15}/></button>}<button type="submit" className="field-submit" aria-label="Show results"><ArrowUpRight size={17}/></button></form>
   <p className="search-help">Try a guest&rsquo;s name, a topic or a country.<span className="search-key"> Press <kbd>/</kbd> to search.</span></p>
  </div></div></section>
  <section className="library page-wrap" aria-label="Episode library">
   {picked&&<div className="collection-banner"><div><span className="micro-label">What you&rsquo;ll learn</span><strong>{picked.label}</strong><p>{picked.intro}</p></div><button type="button" className="text-link" onClick={reset}>Show all conversations</button></div>}
   <div className="filter-chips" role="group" aria-label="Filter by topic">{filters.map(f=><button key={f.label} aria-pressed={!picked&&topic===f.value} onClick={()=>{setCollection('');update('collection','');setTopic(f.value);update('topic',f.value)}}>{f.label}</button>)}</div>
   <div className="library-status" ref={results}><span aria-live="polite">{list.length} {list.length===1?'conversation':'conversations'}</span>{filtered&&<button type="button" className="clear-filters" onClick={clearAll}>Clear filters</button>}<label className="sort-select"><span className="sr-only">Sort conversations</span><select value={sort} onChange={e=>{setSort(e.target.value as keyof typeof sorts);update('sort',e.target.value==='featured'?'':e.target.value)}}>{Object.entries(sorts).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><ChevronDown size={15}/></label></div>
   <h2 className="sr-only">Conversation videos</h2>
   <div className="vg-grid">{visible.map(e=>{const flag=guestFlag(e.id,e.guest);const guest=e.guest||featuredName(e.id);return <article key={e.id} className="vg-card">
    <button type="button" className="vg-thumb" title={e.title} onClick={()=>play(e)} aria-label={`Play ${guest?`${guest}: `:''}${e.title}`}><span className="vg-media"><img src={coverSrc(e)} alt="" loading="lazy" width="1280" height="720"/><span className="vg-play" aria-hidden="true"><Play size={18} fill="currentColor"/></span></span></button>
    <div className="vg-info"><h3 className={/\S{13,}/.test(guest)?'vg-name is-long':'vg-name'}>{guest||'With Anil Bajpai'}</h3>{flag&&<span className="vg-flag" title={flag.country}><img src={flag.src} alt={`Country: ${flag.country}`} width="32" height="32"/></span>}{socialLinksFor(guest).length>0&&<span className="vg-links">{socialLinksFor(guest).map(l=><SocialBadge key={l.url} {...l}/>)}</span>}</div>
   </article>})}</div>
   {canExpand&&<div className="library-more"><button type="button" className="btn btn-outline" aria-expanded={expanded} onClick={toggleMore}>{expanded?'View less':'View more'}</button><span className="library-more-note" aria-live="polite">{expanded?`Showing all ${list.length}`:`Showing ${initial} of ${list.length}`}</span></div>}
   {!list.length&&<div className="empty-state"><Search size={24}/><h3>No conversations found</h3><p>{query?<>Nothing matches &ldquo;{query}&rdquo;{topic&&' in this category'}. Check the spelling, or try a guest&rsquo;s name or a country such as India.</>:'This category has no conversations yet. Choose All to see every episode.'}</p><button className="btn btn-outline" onClick={clearAll}>Show all conversations</button></div>}
  </section>
 </>;
}
