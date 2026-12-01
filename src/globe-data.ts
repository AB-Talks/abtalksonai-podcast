import {HOME_PLACE_ID,categories,episodeRecords,nationOf,nationOrder,placeGroups,type CategoryId,type EpisodeRecord} from './guest-locations';

/**
 * Markers for the "Our Guests Around the World" globe, generated from the episode records in
 * `guest-locations.ts` (add episodes and places there, not here).
 */
export type GlobeEpisode=EpisodeRecord;
export type GlobeLocation={
 id:string;
 /** Button and marker label (city, region or country, as supplied). */
 label:string;
 /** City or region name, or an empty string for a country-level marker. */
 city:string;
 country:string;
 lat:number;lon:number;
 role:'home'|'destination';
 /** Normalised country, e.g. "United States" for USA, Texas or San Francisco. */
 nation:string;
 /** True when the location was supplied as a country only (no city or state). */
 countryOnly:boolean;
 episodes:GlobeEpisode[];
};

export const globeLocations:GlobeLocation[]=placeGroups.map(({place,episodes})=>({
 id:place.id,
 label:place.name,
 city:place.level==='country'?'':place.name,
 country:place.country,
 lat:place.lat,lon:place.lon,
 role:place.id===HOME_PLACE_ID?'home':'destination',
 nation:nationOf(place),
 countryOnly:place.level==='country',
 episodes,
}));

export {categories,episodeRecords};
export type {CategoryId};
export const categoryLabel=(id:CategoryId)=>categories.find(c=>c.id===id)?.label||'';

/** "Bangalore, India", "Texas, USA" or just "India" for a country-level marker. */
export const placeLabel=(l:Pick<GlobeLocation,'city'|'country'>)=>l.city?`${l.city}, ${l.country}`:l.country;

export type LocationView={episodes:GlobeEpisode[];guests:string[]};
/** What a location contains once the category filter is applied (null = all categories). */
export function viewOf(loc:GlobeLocation,category:CategoryId|null):LocationView{
 const episodes=category?loc.episodes.filter(e=>e.category===category):loc.episodes;
 return {episodes,guests:[...new Set(episodes.flatMap(e=>e.guests))]};
}

export type Nation={name:string;locations:GlobeLocation[];episodes:GlobeEpisode[];guests:string[];lat:number;lon:number};
/** Countries that have at least one episode, in the preferred order. The home marker is not a country entry. */
export const nations:Nation[]=(()=>{
 const map=new Map<string,GlobeLocation[]>();
 for(const l of globeLocations){if(l.role==='home'||!l.episodes.length)continue;map.set(l.nation,[...(map.get(l.nation)||[]),l])}
 const rank=(n:string)=>{const i=nationOrder.indexOf(n);return i<0?nationOrder.length:i};
 return [...map.entries()].sort((a,b)=>rank(a[0])-rank(b[0])||a[0].localeCompare(b[0])).map(([name,locations])=>{
  const episodes=locations.flatMap(l=>l.episodes);
  // Centre of the country's markers (average direction on the sphere), used to turn the globe towards it
  let x=0,y=0,z=0;
  for(const l of locations){const la=l.lat*Math.PI/180,lo=l.lon*Math.PI/180;x+=Math.cos(la)*Math.sin(lo);y+=Math.sin(la);z+=Math.cos(la)*Math.cos(lo)}
  const lat=Math.atan2(y,Math.hypot(x,z))*180/Math.PI,lon=Math.atan2(x,z)*180/Math.PI;
  return {name,locations,episodes,guests:[...new Set(episodes.flatMap(e=>e.guests))],lat,lon};
 });
})();
