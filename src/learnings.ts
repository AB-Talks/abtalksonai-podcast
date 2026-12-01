import type {Episode} from './episodes';

/**
 * "What you'll learn" content for the episode dialog.
 *
 * CONTENT TEAM: add or edit an entry below, keyed by the YouTube video id (the id in the episode URL).
 * Every line should come from the episode itself (its official description, chapters or transcript),
 * not from memory. Episodes without an entry show the episode description and an
 * editable placeholder instead.
 */
export type LearningKey='lessons'|'business'|'leadership'|'career'|'challenges'|'future';
export type Learning={source:string;sections:Partial<Record<LearningKey,string[]>>};

export const learningSections:{key:LearningKey;title:string}[]=[
 {key:'lessons',title:'Key lessons'},
 {key:'business',title:'Business insights'},
 {key:'leadership',title:'Leadership principles'},
 {key:'career',title:'Career advice'},
 {key:'challenges',title:'Challenges & experiences'},
 {key:'future',title:'Future industry perspectives'},
];

export const learnings:Record<string,Learning>={
 // Source: official YouTube chapters for this episode.
 '8UWedEcdUAk':{source:'Official episode chapters on YouTube',sections:{
  lessons:['Becoming a Submariner: An Elite Volunteer Force','Sonar vs Radar: Why Listening Matters Underwater','Punctuality: When Your Office Sails Without You!'],
  business:['Do Companies Underestimate Military Veterans?','VeteransPro Solutions: How to Connect'],
  leadership:['The Biggest Leadership Lesson from the Navy: Take Ownership','The Navy’s Morning Briefing: The Original Daily Stand-Up','What Does Discipline Really Mean?','Making Critical Decisions Under Pressure'],
  career:['Why Veterans Need a Second Career','Commander Ram’s Veteran Mentorship Program','Can Both Partners Have Careers in a Military Family?'],
  challenges:['Life Inside a Submarine: 100 People, 2 Washrooms','The Biggest Risks of Living Underwater','Family, Secrecy and Support Behind Military Life','The NDA Swimming Pool: Jump Into the Deep End'],
  future:['How Is AI Being Used in the Armed Forces?','The Mission to Help 10,000 Veterans'],
 }},
 // Source: official YouTube chapters for this episode.
 '7WzSpSLDAlk':{source:'Official episode chapters on YouTube',sections:{
  lessons:['How to Spot the Next Big Thing: Pattern Recognition','Journey Capital: The One Thing AI Can’t Replace','AstroTalk Unicorn Story & The Power of Networking'],
  business:['Raising $60–70 Million From Goldman Sachs & Lehman Brothers','AI Recruitment: AI That Interviews Engineers','India vs USA: Where Are the Biggest Startup Opportunities?'],
  leadership:['Startup Advice for Young Founders: Travis Kalanick’s Lesson','When to Quit Your Job & Start a Business: Burn the Ships','Steve Jobs’ Best Advice: Stay Hungry, Stay Foolish'],
  career:['No Campus Hiring? Career Advice for Freshers','Best Skill Strategy for Graduates: The Tool Belt Model','Domain Knowledge vs Curiosity: What AI Still Can’t Do'],
  challenges:['Building His First Startup in 1998, Before Google','Silicon Valley & A Healthcare Startup Exit','EdTech Startup & Deepak Chopra’s Online University'],
  future:['The Next Big Thing in 2026: AI Agents for Every Engineer','AI Tokens Are the New Salary: 20 Hours + 40,000 Tokens','Jobless Future? Polymaths & Independent Workers','Will AI Make Food, Housing & Clothing Free?'],
 }},
};

export const learningFor=(episode:Episode)=>learnings[episode.id]||null;
