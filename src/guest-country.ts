import {episodeRecords,nationOf,resolvePlace} from './guest-locations';

/**
 * The country shown as a flag on a conversation card. It comes only from the supplied locations in
 * guest-locations.ts; a guest without one there gets no flag.
 */
const flagFiles:Record<string,string>={'India':'india','United States':'united-states','United Kingdom':'united-kingdom','UAE':'uae','Germany':'germany','Israel':'israel'};

const countryOf=(location:string|null)=>{const place=resolvePlace(location);return place?nationOf(place):null};
const key=(name:string)=>name.trim().toLowerCase();

/** First name without titles, so "Sqn Ldr (Retd.) Ankita Deswal" agrees with "Ankita Deswal". */
const firstName=(name:string)=>key(name).replace(/^(sqn ldr \(retd\.\)|prof\.|dr\.)\s*(dr\.\s*)?/,'').split(/\s+/)[0];

const byGuest=new Map<string,Set<string>>();
for(const record of episodeRecords){
 const country=countryOf(record.location);if(!country)continue;
 for(const guest of record.guests)byGuest.set(key(guest),(byGuest.get(key(guest))||new Set()).add(country));
}

/**
 * Countries confirmed by the content team, keyed by the guest name exactly as the cards show it. They
 * set the card flag only (the world map is not affected) and take priority over the location records.
 */
const confirmed=new Map(Object.entries({
 'Neeraj Bansal':'United States',
 'Navisha Prabhakar':'India',
 'Pranav Pai':'India',
 'Dr. Aniruddha Malpani':'India',
 'Andrew Steiger':'United States',
 'Angshuman Kanjilal':'India',
 'Aryan Mohindra':'United States',
 'Chandrani Mukherjee':'United States',
 'David Ross':'India',
 'Dr. Manish Gupta':'India',
 'Gaurav Mathur':'India',
 'Hash Basheer':'UAE',
 'Marvin Martinez':'United States',
 'Ramit Tyagi':'India',
 'Vineet Kumar':'India',
 'Vladimir Greavu':'Germany',
}).map(([name,country])=>[key(name),country]));

/**
 * A confirmed country wins, then the guest's name in the records (when it has a single country).
 * Otherwise the episode id is used, but only if that record names the same person: a few records point
 * at another guest's video.
 */
export function guestFlag(episodeId:string,guest:string){
 const named=guest?byGuest.get(key(guest)):undefined;
 let country=confirmed.get(key(guest))??(named?.size===1?[...named][0]:null);
 if(!country){
  const record=episodeRecords.find(r=>r.episodeId===episodeId);
  if(record&&(!guest||!record.guests.length||record.guests.some(g=>firstName(g)===firstName(guest))))country=countryOf(record.location);
 }
 return country&&flagFiles[country]?{country,src:`/assets/flags/${flagFiles[country]}.svg`}:null;
}
