import type {MouseEvent} from 'react';
import {ArrowUpRight,Compass,Cpu,Rocket,Sprout,Telescope,TrendingUp} from 'lucide-react';
import {Kicker} from './site';

type Category={title:string;text:string;icon:typeof Rocket;query:{topic?:string;q?:string;collection?:string}};
const categories:Category[]=[
 {title:'Entrepreneurship & Business',text:'How founders spot opportunities, build companies and turn ideas into lasting businesses.',icon:Rocket,query:{collection:'entrepreneurship'}},
 {title:'Leadership & Decision Making',text:'Principles for leading teams and making clear decisions when the stakes are high.',icon:Compass,query:{collection:'leadership'}},
 {title:'Investing & Business Growth',text:'What investors look for, how companies get funded and what helps them scale.',icon:TrendingUp,query:{collection:'investing'}},
 {title:'Technology & Innovation',text:'AI, engineering and emerging technology, explained by the people building them.',icon:Cpu,query:{collection:'technology'}},
 {title:'Career & Personal Growth',text:'Practical advice on skills, careers and growing through every stage of work.',icon:Sprout,query:{collection:'career'}},
 {title:'Industry Insights & Future Trends',text:'Where industries are heading and what the next few years could look like.',icon:Telescope,query:{collection:'industry'}},
];

const hrefFor=(query:Category['query'])=>`/conversations?${new URLSearchParams(query as Record<string,string>)}`;
function open(event:MouseEvent<HTMLAnchorElement>,href:string){
 if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 event.preventDefault();history.pushState(null,'',href);dispatchEvent(new PopStateEvent('popstate'));scrollTo({top:0,behavior:'instant'});
}

export function WhatYoullLearn(){
 return <section className="page-wrap learn-section" aria-labelledby="learn-title">
  <div className="learn-head"><Kicker>What you&rsquo;ll learn</Kicker><h2 id="learn-title">More than conversations. Real takeaways.</h2><p>Every conversation brings a new perspective, practical lessons and insights from people who have built, led and transformed industries.</p></div>
  <ul className="learn-cards">{categories.map(({title,text,icon:Icon,query})=>{const href=hrefFor(query);return <li key={title}><a className="learn-card" href={href} onClick={e=>open(e,href)}><span className="learn-icon" aria-hidden="true"><Icon size={22} strokeWidth={1.6}/></span><h3>{title}</h3><p>{text}</p><span className="learn-link">Explore Conversations <ArrowUpRight size={15}/></span></a></li>})}</ul>
 </section>;
}
