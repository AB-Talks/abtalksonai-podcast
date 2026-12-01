/**
 * Podcast episodes, guests and locations: the single data source for the "Our Guests Around the
 * World" globe (markers, location buttons, category filters, search, statistics and the panel).
 *
 * CONTENT TEAM
 * - Add or edit an episode in `episodeRecords`: title and guest names exactly as they should be
 *   displayed, the location exactly as supplied (or `null`), and the category.
 * - Cities are matched to `places` through their aliases, so "Bangalore" and "Bengaluru" share one
 *   marker and "United States" and "USA" are the same place.
 * - A location is drawn at the precision supplied (city, state/region or country). A supplied
 *   location that is not in `places` is kept and reported, but not drawn until a place with reliable
 *   coordinates is added. Episodes with `location:null` are never given coordinates.
 * - `episodeId` (YouTube video id) is only set where the episode already exists on this site, so it
 *   can open in the player. Leave it out otherwise.
 */
export type Place={
 id:string;
 /** Name shown on the marker and buttons. For a country-level place this is the country. */
 name:string;
 country:string;
 level:'city'|'region'|'country';
 lat:number;lon:number;
 /** Other spellings seen in supplied lists. Matching ignores case and punctuation. */
 aliases?:string[];
};

export const HOME_PLACE_ID='frisco';

export const places:Place[]=[
 // India
 {id:'noida',name:'Noida',country:'India',level:'city',lat:28.5355,lon:77.391},
 {id:'bangalore',name:'Bangalore',country:'India',level:'city',lat:12.9716,lon:77.5946,aliases:['Bengaluru','Bengaluru, India','Bangalore, Karnataka']},
 {id:'delhi',name:'Delhi',country:'India',level:'city',lat:28.6139,lon:77.209,aliases:['New Delhi','New Delhi, India','Delhi NCR']},
 {id:'gurugram',name:'Gurugram',country:'India',level:'city',lat:28.4595,lon:77.0266,aliases:['Gurgaon','Gurgaon, India']},
 {id:'mumbai',name:'Mumbai',country:'India',level:'city',lat:19.076,lon:72.8777,aliases:['Bombay']},
 {id:'hyderabad',name:'Hyderabad',country:'India',level:'city',lat:17.385,lon:78.4867},
 {id:'pune',name:'Pune',country:'India',level:'city',lat:18.5204,lon:73.8567},
 {id:'chennai',name:'Chennai',country:'India',level:'city',lat:13.0827,lon:80.2707,aliases:['Madras']},
 {id:'kolkata',name:'Kolkata',country:'India',level:'city',lat:22.5726,lon:88.3639,aliases:['Calcutta']},
 {id:'india',name:'India',country:'India',level:'country',lat:22.5937,lon:78.9629},
 // Middle East
 {id:'dubai',name:'Dubai',country:'UAE',level:'city',lat:25.2048,lon:55.2708,aliases:['Dubai, United Arab Emirates']},
 {id:'abudhabi',name:'Abu Dhabi',country:'UAE',level:'city',lat:24.4539,lon:54.3773},
 {id:'uae',name:'UAE',country:'UAE',level:'country',lat:24.0,lon:54.0,aliases:['United Arab Emirates']},
 {id:'israel',name:'Israel',country:'Israel',level:'country',lat:31.05,lon:34.85},
 // Europe
 {id:'london',name:'London',country:'United Kingdom',level:'city',lat:51.5074,lon:-0.1278,aliases:['London, UK','London, England']},
 {id:'scotland',name:'Scotland',country:'UK',level:'region',lat:56.49,lon:-4.2,aliases:['Scotland, United Kingdom']},
 {id:'uk',name:'United Kingdom',country:'United Kingdom',level:'country',lat:54.0,lon:-2.0,aliases:['UK','U.K.','Great Britain']},
 {id:'berlin',name:'Berlin',country:'Germany',level:'city',lat:52.52,lon:13.405},
 {id:'munich',name:'Munich',country:'Germany',level:'city',lat:48.1351,lon:11.582,aliases:['München']},
 {id:'germany',name:'Germany',country:'Germany',level:'country',lat:51.0,lon:10.0},
 {id:'paris',name:'Paris',country:'France',level:'city',lat:48.8566,lon:2.3522},
 {id:'amsterdam',name:'Amsterdam',country:'Netherlands',level:'city',lat:52.3676,lon:4.9041},
 {id:'zurich',name:'Zurich',country:'Switzerland',level:'city',lat:47.3769,lon:8.5417,aliases:['Zürich']},
 {id:'bucharest',name:'Bucharest',country:'Romania',level:'city',lat:44.4268,lon:26.1025},
 // North America
 {id:'frisco',name:'Frisco',country:'USA',level:'city',lat:33.1507,lon:-96.8236,aliases:['Frisco, TX','Frisco, Texas']},
 {id:'newyork',name:'New York',country:'USA',level:'city',lat:40.7128,lon:-74.006,aliases:['New York City','NYC','New York, NY','New York, United States']},
 {id:'sanfrancisco',name:'San Francisco',country:'USA',level:'city',lat:37.7749,lon:-122.4194,aliases:['San Francisco, CA','SF Bay Area','San Francisco Bay Area','San Francisco, United States']},
 {id:'california',name:'California',country:'USA',level:'region',lat:36.7783,lon:-119.4179,aliases:['California, United States']},
 {id:'seattle',name:'Seattle',country:'USA',level:'city',lat:47.6062,lon:-122.3321},
 {id:'boston',name:'Boston',country:'USA',level:'city',lat:42.3601,lon:-71.0589},
 {id:'chicago',name:'Chicago',country:'USA',level:'city',lat:41.8781,lon:-87.6298,aliases:['Chicago, IL']},
 {id:'houston',name:'Greater Houston',country:'USA',level:'region',lat:29.7604,lon:-95.3698,aliases:['Houston','Houston, USA','Houston, TX']},
 {id:'texas',name:'Texas',country:'USA',level:'region',lat:31.0,lon:-100.0,aliases:['Texas, United States']},
 {id:'dallas',name:'Dallas',country:'USA',level:'city',lat:32.7767,lon:-96.797},
 {id:'usa',name:'USA',country:'USA',level:'country',lat:39.5,lon:-98.35,aliases:['United States','United States of America','U.S.','U.S.A.','US']},
 {id:'toronto',name:'Toronto',country:'Canada',level:'city',lat:43.6532,lon:-79.3832},
 {id:'canada',name:'Canada',country:'Canada',level:'country',lat:56.13,lon:-106.35},
 // Asia-Pacific
 {id:'singapore',name:'Singapore',country:'Singapore',level:'city',lat:1.3521,lon:103.8198},
 {id:'tokyo',name:'Tokyo',country:'Japan',level:'city',lat:35.6762,lon:139.6503},
 {id:'sydney',name:'Sydney',country:'Australia',level:'city',lat:-33.8688,lon:151.2093},
 {id:'australia',name:'Australia',country:'Australia',level:'country',lat:-25.27,lon:133.78},
];

export type CategoryId='entrepreneurship'|'leadership'|'investing'|'technology'|'career'|'industry';
export const categories:{id:CategoryId;label:string}[]=[
 {id:'entrepreneurship',label:'Entrepreneurship & Business'},
 {id:'leadership',label:'Leadership & Decision Making'},
 {id:'investing',label:'Investing & Business Growth'},
 {id:'technology',label:'Technology & Innovation'},
 {id:'career',label:'Career & Personal Growth'},
 {id:'industry',label:'Industry Insights & Future Trends'},
];

export type EpisodeRecord={
 /** Position in the supplied list (1 to 41). */
 no:number;
 title:string;
 /** Guest names exactly as displayed. Empty when the guest is not available. */
 guests:string[];
 /** Location exactly as supplied, or null when it was not available or not specified. */
 location:string|null;
 category:CategoryId;
 /** YouTube video id of the matching episode already on this site, if there is one. */
 episodeId?:string;
};

// Categories follow the six groups of the supplied list, in order.
export const episodeRecords:EpisodeRecord[]=[
 // Entrepreneurship & Business
 {no:1,title:'Next Billion-Dollar Startup Idea? AI, Healthcare & Venture Capital',guests:['Sunil Grover'],location:'San Francisco, USA',category:'entrepreneurship',episodeId:'m19dviOKDbk'},
 {no:2,title:'Building Startups in the Age of AI',guests:['Vishrut Srivastava'],location:'Mumbai, India',category:'entrepreneurship',episodeId:'TdJossQ4UXU'},
 {no:3,title:'From McKinsey to AI Startup: The Real Story of Building in the Agentic AI Era',guests:['Yahya Cheema'],location:'San Francisco, USA',category:'entrepreneurship',episodeId:'Z8xub7Oc-sk'},
 {no:4,title:'Startup Hurdles, GenAI & Business Transformation: Inside the Founder Journey',guests:[],location:null,category:'entrepreneurship',episodeId:'QYO-UjvSuNM'},
 {no:5,title:'What Coca-Cola, GenAI & Agentic Commerce Reveal About the Future of Brands',guests:['Pavi Gupta'],location:'Chicago, USA',category:'entrepreneurship',episodeId:'joPm-w5VBGg'},
 {no:6,title:'Why Most AI Startups Fail: AI Investing, Agentic AI & Enterprise AI',guests:['David Brown'],location:'California, USA',category:'entrepreneurship',episodeId:'fYXAbtHbYuk'},
 {no:7,title:"From Intel to AI Startup: The Truth About Agentic AI, GCCs & India's AI Future",guests:['Ananthanarayanan S'],location:'Delhi, India',category:'entrepreneurship',episodeId:'LYeJu_sA1JM'},
 // Leadership & Decision Making
 {no:8,title:'Operation Sindoor, Rafale & AI in Defence',guests:['Ankita Deswal'],location:'Delhi, India',category:'leadership',episodeId:'R_eRsCIGCik'},
 {no:9,title:'The New Rules of Work: GenAI, Productivity & Leadership, Work Culture – Part 2',guests:['Nikhil Bimbrahw'],location:'Delhi, India',category:'leadership',episodeId:'-UslVSo-BiI'},
 {no:10,title:'Not Just Engineering: Career Choices, AI Leadership & Corporate Reality – Part 1',guests:[],location:null,category:'leadership',episodeId:'UWD2CUte-qo'},
 {no:11,title:'AI and Human Values',guests:['Nagendra Singh'],location:'Mumbai, India',category:'leadership'},
 {no:12,title:'Terrifying Reality of Submarines',guests:['Commander Ram'],location:'Delhi, India',category:'leadership'},
 // Investing & Business Growth
 {no:13,title:'How Investors Decide Which AI Startups Will Win',guests:['Stefano Ferrara'],location:'Dubai, UAE',category:'investing',episodeId:'S8bp9Axa0EI'},
 {no:14,title:'Why Anthropic Is Winning The Game?',guests:['Zahir Akhtar Ahmed'],location:'Bengaluru, India',category:'investing',episodeId:'51DNjTyDfso'},
 {no:15,title:'Why Enterprise Governance Fails (And How Practitioners Fix It)',guests:['Indrajit Kar','Zonunfeli Ralte'],location:'India',category:'investing',episodeId:'xIHCJr3nVRo'},
 {no:16,title:'90% of AI Projects FAIL! ChatGPT, Claude, LLMs & AI Startups',guests:['Rajan Gupta'],location:'Gurugram, India',category:'investing',episodeId:'bt_qiMY3zvs'},
 // Technology & Innovation
 {no:17,title:'Why AI Agents Are Your New Employees',guests:['Kevin Surace'],location:'New York, USA',category:'technology',episodeId:'B2roTlSVjhI'},
 {no:18,title:'AI vs Human Intelligence: Will AI Kill Coding Jobs?',guests:['Vijay Srinivas'],location:'Bangalore, India',category:'technology',episodeId:'tDbW1XodB-o'},
 {no:19,title:'The Biggest AI Trends of 2026: Claude AI, AI Agents & Physical AI',guests:['Abhishek Gupta'],location:'New York, USA',category:'technology',episodeId:'qs4YkGZKAuM'},
 {no:20,title:'Claude AI vs ChatGPT: The Real Future of AI Jobs Nobody Talks About',guests:['Tapan Kumar Datta'],location:'Delhi, India',category:'technology',episodeId:'FtHy58fmi8E'},
 {no:21,title:'AI Tools 2025: GenAI & Agentic AI Skills That Will 10X Your Career, Cursor',guests:[],location:null,category:'technology'},
 {no:22,title:'Meet the Next Evolution of AI',guests:['Ankit'],location:'USA',category:'technology',episodeId:'DKNVC6QcjfQ'},
 {no:23,title:'AI in Medicine: GenAI, Drug Discovery & The Future of Healthcare in 2025',guests:['Andrew Steiger'],location:'United States',category:'technology'},
 {no:24,title:'AI x Life Sciences: Startup Strategy, Data Readiness & the Future of Drug Discovery',guests:['Nagendra Singh'],location:'Mumbai, India',category:'technology',episodeId:'hJJpezzr4oQ'},
 {no:25,title:'AI in Healthcare: Agentic AI, Value Creation & Future of Medicine',guests:['Bhabesh Panigrahi'],location:'Bangalore, India',category:'technology',episodeId:'SCLlaj20i8U'},
 // Career & Personal Growth
 {no:26,title:'AI Skills Every Student Needs in 2026',guests:['Beny Rubinstein'],location:'Israel',category:'career',episodeId:'jZqR3_Vj4Fk'},
 {no:27,title:'How to Build a Career in the Age of AI',guests:['Shlok Gupta'],location:'Greater Houston, USA',category:'career',episodeId:'Wtr2BVEFfrI'},
 {no:28,title:'Is AI Really Taking Our Jobs?',guests:['Vineet Kumar'],location:null,category:'career',episodeId:'JYNslC2ND8g'},
 {no:29,title:'Will AI Replace Jobs? The Truth About Agentic AI, Physical AI & The Future of Careers',guests:['Tiankai Feng'],location:'Germany',category:'career',episodeId:'D84DbQVZjtY'},
 {no:30,title:'What Freshers Must Know in 2026: Banking, Data & AI Careers',guests:['Viswanath S.R'],location:'United Kingdom',category:'career',episodeId:'YWlKyKwOavo'},
 {no:31,title:'Are Coders Enough to Build India’s Future in 2025?',guests:['David Smith Maanthi'],location:null,category:'career'},
 {no:32,title:'From Python to Prompt Engineering — How AI Is Shaping the Next Generation of Developers',guests:['Manish Kumar'],location:'Pune, India',category:'career',episodeId:'9eJ9QOzVCzQ'},
 {no:33,title:'AI Engineer Roadmap, Tools, Agents & The Future of Jobs',guests:['Lakshman Jamili'],location:'Texas, USA',category:'career',episodeId:'z8KwdaK108k'},
 {no:34,title:'AI and India’s Tech Revolution: How Developers Can Win the Future',guests:['Rahul Aggarwal'],location:'USA',category:'career',episodeId:'rp87zhFJZgU'},
 {no:35,title:'Freshers Are Coding Like 10-Year Seniors Now. Who Gets Fired First?',guests:[],location:null,category:'career'},
 // Industry Insights & Future Trends
 {no:36,title:'Is AI Dangerous? The Future of Jobs, Autonomous Cars & India',guests:['Prof. Dr. Kathrin Kind'],location:'United Kingdom',category:'industry',episodeId:'6ZsgA6UvOFk'},
 {no:37,title:'AI vs Jobs: What Happens to 90 Million Workers by 2030?',guests:['John Straw'],location:'Scotland, UK',category:'industry',episodeId:'imGYBKye9Mw'},
 {no:38,title:'Infosys Is Transforming Into an AI Company',guests:['Naresh Choudhary'],location:'Bangalore, India',category:'industry',episodeId:'c670l6y7ksA'},
 {no:39,title:'The Truth About Studying in USA in 2026: Masters, Jobs, Immigration',guests:['Sriram Arumelli'],location:'San Francisco, USA',category:'industry',episodeId:'qCRBzhVTlyw'},
 {no:40,title:'Will Agentic AI Replace Humans? Future of AI Agents in Next 5 Years',guests:[],location:null,category:'industry',episodeId:'g1NmvYdybho'},
 {no:41,title:'AI, Architects & Cultural Shifts: Tech’s Future by 2030',guests:['Balaji Raghunanthan'],location:'Bangalore, India',category:'industry',episodeId:'B6pIxIZm_2A'},
 // Added from the site's own episode archive: titles that place the guest's story in Dubai.
 {no:42,title:'Journey to Build AI Startup In Dubai',guests:['Aqeel Syed Shamsi'],location:'Dubai, UAE',category:'entrepreneurship',episodeId:'39dyJuJBm4Q'},
 {no:43,title:'Women Entrepreneurs in Dubai',guests:['Divya Unnikrishnan'],location:'Dubai, UAE',category:'entrepreneurship',episodeId:'iR0wqpFqMhE'},
 {no:44,title:'Future of Jobs in Dubai: Agentic AI & SmartBricks Startup Story',guests:['Rewin Koul'],location:'Dubai, UAE',category:'career',episodeId:'kQyaFak-iWw'},
];

/* ---------- Derived data (nothing below is hand-entered) ---------- */
const key=(s:string)=>s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const lookup=new Map<string,Place>();
for(const p of places){
 lookup.set(key(p.name),p);
 if(p.level!=='country')lookup.set(key(`${p.name} ${p.country}`),p);
 for(const a of p.aliases||[])lookup.set(key(a),p);
}
/** Finds the place for a supplied location, or null when it is not in `places`. */
export function resolvePlace(location:string|null):Place|null{
 if(!location)return null;
 return lookup.get(key(location))||null;
}

/** Country a place belongs to, normalised (USA -> United States, Scotland/UK -> United Kingdom, Dubai -> UAE). */
const nationNames:Record<string,string>={USA:'United States','United States':'United States',UK:'United Kingdom','United Kingdom':'United Kingdom',UAE:'UAE','United Arab Emirates':'UAE'};
export const nationOf=(p:Place)=>nationNames[p.country]||p.country;
/** Preferred order of the country buttons; any other country is added after these. */
export const nationOrder=['India','United States','United Kingdom','UAE','Germany','Israel'];

export type MappedEpisode=EpisodeRecord&{placeId:string};
export type PlaceGroup={place:Place;episodes:MappedEpisode[]};

const mapped:MappedEpisode[]=[];
export const noGuest:EpisodeRecord[]=[];
export const noLocation:EpisodeRecord[]=[];
export const notYetPlaced:EpisodeRecord[]=[];
for(const e of episodeRecords){
 if(!e.guests.length)noGuest.push(e);
 if(!e.location){noLocation.push(e);continue}
 const place=resolvePlace(e.location);
 if(!place){notYetPlaced.push(e);continue}
 mapped.push({...e,placeId:place.id});
}

/** Episodes grouped by place, in display order. The home place is always present, even when empty. */
export const placeGroups:PlaceGroup[]=(()=>{
 const byId=new Map<string,PlaceGroup>();
 const home=places.find(p=>p.id===HOME_PLACE_ID)!;
 byId.set(home.id,{place:home,episodes:[]});
 for(const e of mapped){
  const place=places.find(p=>p.id===e.placeId)!;
  if(!byId.has(place.id))byId.set(place.id,{place,episodes:[]});
  byId.get(place.id)!.episodes.push(e);
 }
 return [...byId.values()].sort((a,b)=>(a.place.id===HOME_PLACE_ID?-1:b.place.id===HOME_PLACE_ID?1:0)||b.episodes.length-a.episodes.length||a.place.name.localeCompare(b.place.name));
})();

const uniqueGuests=(eps:EpisodeRecord[])=>new Set(eps.flatMap(e=>e.guests));
export const guestStats={
 episodes:episodeRecords.length,
 /** Distinct named guests across all episodes. */
 guests:uniqueGuests(episodeRecords).size,
 /** Distinct named guests who have a mapped location (counted once each). */
 mappedGuests:uniqueGuests(mapped).size,
 mappedEpisodes:mapped.length,
 /** Distinct places with at least one episode (the empty home marker is not counted). */
 mappedLocations:placeGroups.filter(g=>g.episodes.length>0).length,
 categories:new Set(episodeRecords.map(e=>e.category)).size,
 episodesWithoutGuest:noGuest.length,
 episodesWithoutLocation:noLocation.length,
};
