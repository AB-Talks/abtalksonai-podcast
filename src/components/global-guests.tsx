import {useEffect,useMemo,useRef,useState} from 'react';
import {Globe2,MapPin,Mic,Play,Search,Users,X} from 'lucide-react';
import {categoryLabel,episodeRecords,globeLocations,nations,type GlobeEpisode} from '../globe-data';
import {HOME_PLACE_ID,nationOf,resolvePlace} from '../guest-locations';
import {useEpisodeCatalogue} from '../episode-feed';
import {Kicker,usePlayer} from './site';
import {GuestMap} from './guest-map';
import {homeSkyline,landmarks,type Landmark} from '../landmarks';

const guestsOf=(e:GlobeEpisode)=>e.guests.length?e.guests.join(' & '):'Guest name not available';
// Only country names are shown; city-level data is still used to place the markers.
const whereOf=(e:GlobeEpisode)=>{const p=resolvePlace(e.location);return p?nationOf(p):e.guests.length?'Not specified':'Not available'};
const plural=(n:number,one:string,many:string)=>`${n} ${n===1?one:many}`;
const home=globeLocations.find(l=>l.role==='home')||globeLocations[0];
// Guest and conversation totals are the figures supplied by the site owner; they are larger than the records
// plotted on the map, so they are not derived from them. Countries is counted from the map records.
const TOTAL_GUESTS=53,TOTAL_CONVERSATIONS=52;
const stats=[{Icon:Users,value:TOTAL_GUESTS,label:'Total Global Guests'},{Icon:Globe2,value:nations.length,label:'Countries Represented'},{Icon:Mic,value:TOTAL_CONVERSATIONS,label:'Total Conversations'}];
const CardPhoto=({photo}:{photo:Landmark})=><figure className="gr-photo"><img src={photo.image} alt={photo.name} loading="lazy" decoding="async" style={{objectPosition:photo.focus}}/>
 <figcaption><a href={photo.source} target="_blank" rel="noopener noreferrer" aria-label={`Photo credit: ${photo.name} by ${photo.artist}, ${photo.license}`}>{photo.name} · {photo.artist}, {photo.license}</a></figcaption></figure>;

/**
 * Home page section: flat world map with photo pins and country-wise navigation. The home location is a
 * separate button; each country button lists its guests and episodes. All of it comes from one dataset.
 */
export function GlobalGuests(){
 const {archiveEpisodes}=useEpisodeCatalogue();
 const {play}=usePlayer();
 const root=useRef<HTMLElement>(null);
 const [shown,setShown]=useState(false);
 /** null = home; otherwise the selected country. */
 const [nation,setNation]=useState<string|null>(null);
 const [episodeNo,setEpisodeNo]=useState<number|null>(null);
 const [query,setQuery]=useState('');

 useEffect(()=>{
  const el=root.current;if(!el)return;
  const reveal=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){setShown(true);reveal.disconnect()}},{threshold:0.15});
  reveal.observe(el);
  return()=>reveal.disconnect();
 },[]);

 const current=nation?nations.find(n=>n.name===nation)||null:null;
 const guestCount=current?current.guests.length:0;
 const episodeCount=current?current.episodes.length:0;
 const episode=episodeNo?episodeRecords.find(e=>e.no===episodeNo)||null:null;
 const results=useMemo(()=>{
  const q=query.trim().toLowerCase();if(!q)return [];
  return episodeRecords.filter(e=>{const p=resolvePlace(e.location);return `${e.title} ${e.guests.join(' ')} ${e.location||''} ${whereOf(e)} ${p?nationOf(p):''} ${categoryLabel(e.category)}`.toLowerCase().includes(q)}).slice(0,6);
 },[query]);

 const chooseHome=()=>{setNation(null);setEpisodeNo(null)};
 const chooseNation=(name:string)=>{setNation(name);setEpisodeNo(null)};
 const chooseEpisode=(e:GlobeEpisode)=>{
  const p=resolvePlace(e.location);if(p&&p.id!==HOME_PLACE_ID)setNation(nationOf(p));
  setEpisodeNo(e.no);
 };
 const pickResult=(e:GlobeEpisode)=>{chooseEpisode(e);setQuery('')};
 const watch=(e:GlobeEpisode)=>{const x=e.episodeId?archiveEpisodes.find(a=>a.id===e.episodeId):undefined;if(x)play(x)};
 const canWatch=(e:GlobeEpisode)=>Boolean(e.episodeId&&archiveEpisodes.some(a=>a.id===e.episodeId));

 return <section className={`global-guests page-wrap ${shown?'is-in':''}`} ref={root} aria-labelledby="globe-title">
  <header className="globe-head"><Kicker>Global reach</Kicker><h2 id="globe-title">Our Guests Around the World.</h2></header>
  <div className="globe-layout">
   <div className="globe-stage">
    <GuestMap nations={nations} home={home} selected={nation} visible={shown} onSelectNation={chooseNation} onSelectHome={chooseHome}/>
    <p className="globe-caption">Lines show podcast conversations connecting our home to where our guests are based, not flight routes. Select a photo pin or a country.</p>
    <dl className="gr-stats">{stats.map(({Icon,value,label})=><div key={label}><Icon size={18} strokeWidth={1.7} aria-hidden="true"/><dd>{value}</dd><dt>{label}</dt></div>)}</dl>
   </div>
   <aside className="globe-panel" aria-label="Global conversations">
    <span className="micro-label">GLOBAL CONVERSATIONS</span>
    <h3>Connecting ideas, perspectives and leaders across borders.</h3>
    <div className="globe-search">
     <label className="sr-only" htmlFor="globe-search-input">Search guests, episodes, countries or categories</label>
     <Search size={16} aria-hidden="true"/>
     <input id="globe-search-input" type="search" maxLength={80} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search guest, episode, location or category" autoComplete="off"/>
     {query&&<button type="button" aria-label="Clear search" onClick={()=>setQuery('')}><X size={15}/></button>}
     {query.trim()&&<ul className="globe-results" role="listbox" aria-label="Search results">{results.length?results.map(e=><li key={e.no}><button type="button" role="option" aria-selected="false" onClick={()=>pickResult(e)}><strong>{e.title}</strong><span>{guestsOf(e)} · {whereOf(e)} · {categoryLabel(e.category)}</span></button></li>):<li className="globe-results-empty">No matches for “{query.trim()}”. Try a guest name, or a country such as India.</li>}</ul>}
    </div>
    <div className="globe-tabs" role="group" aria-label="Choose a country">
     <button type="button" className="is-home" aria-pressed={!nation} onClick={chooseHome}>{home.label}<span className="globe-tab-home">Home</span></button>
     {nations.map(n=><button key={n.name} type="button" aria-pressed={nation===n.name} onClick={()=>chooseNation(n.name)}>{n.name}</button>)}
    </div>
    <div className="globe-info" aria-live="polite">
     {current?<>
      <div className="gr-top">
       <div className="gr-top-copy">
        <div className="globe-place"><MapPin size={16}/><span><strong>{current.name}</strong></span></div>
        <em className="gr-count">{plural(guestCount,'guest','guests')} · {plural(episodeCount,'episode','episodes')}</em>
        {landmarks[current.name]&&<p>Pictured: {landmarks[current.name].name}, a landmark representing the country.</p>}
       </div>
       {landmarks[current.name]&&<CardPhoto photo={landmarks[current.name]}/>}
      </div>
      <div className="globe-cities"><section className="globe-city" aria-label={`Guests from ${current.name}`}>
       <ul className="globe-guests-list">{current.guests.map(g=><li key={g}><strong>{g}</strong><ul>{current.episodes.filter(e=>e.guests.includes(g)).map(e=><li key={e.no}><button type="button" className={`${e.no===episodeNo?'is-selected':''}${canWatch(e)?' is-playable':' is-unavailable'}`} aria-pressed={e.no===episodeNo} aria-haspopup={canWatch(e)?'dialog':undefined} aria-label={canWatch(e)?`Play: ${e.title}`:`${e.title} (video coming soon)`} onClick={()=>{chooseEpisode(e);watch(e)}}><span className="globe-ep-title">{e.title}</span>{canWatch(e)?<Play className="globe-ep-play" size={14} fill="currentColor" aria-hidden="true"/>:<em className="globe-ep-soon">Video coming soon</em>}</button></li>)}</ul></li>)}</ul>
      </section></div>
     </>:<>
      <div className="gr-top">
       <div className="gr-top-copy">
        <div className="globe-place"><MapPin size={16}/><span><strong>Frisco, USA · Home</strong></span></div>
        <em className="gr-count">Home of ABTalksOnAI</em>
        <p>The connection lines start here. Explore the global locations where our guests are based.</p>
       </div>
       <CardPhoto photo={homeSkyline}/>
      </div>
     </>}
    </div>
    {episode&&<div className="globe-episode-card" aria-live="polite">
     <span className="micro-label">Episode {episode.no}</span>
     <strong>{episode.title}</strong>
     <dl>
      <div><dt>Guest</dt><dd>{guestsOf(episode)}</dd></div>
      <div><dt>Location</dt><dd>{whereOf(episode)}</dd></div>
      <div><dt>Category</dt><dd>{categoryLabel(episode.category)}</dd></div>
     </dl>
     {canWatch(episode)&&<button type="button" className="text-link" onClick={()=>watch(episode)}><Play size={13} fill="currentColor"/> Watch the conversation</button>}
    </div>}
   </aside>
  </div>
 </section>;
}
