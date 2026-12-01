import {type Episode} from '../episodes';
import {learningFor,learningSections} from '../learnings';

/** "What you'll learn from this conversation" panel for the episode dialog. */
export function LearningOutcomes({episode}:{episode:Episode}){
 const learning=learningFor(episode);
 const who=episode.guest||'this episode';
 return <div className="learn-panel">
  <span className="topic-tag">{episode.guest?`${episode.guest} with Anil Bajpai`:'Hosted by Anil Bajpai'}</span>
  <h3>What You&rsquo;ll Learn From This Conversation</h3>
  {learning?<>
   <div className="learn-grid">{learningSections.filter(s=>learning.sections[s.key]?.length).map(s=><section key={s.key} className="learn-block"><h4>{s.title}</h4><ul>{learning.sections[s.key]!.map(item=><li key={item}>{item}</li>)}</ul></section>)}</div>
   <small className="learn-source">Topics taken from: {learning.source}.</small>
  </>:<>
   {episode.summary&&<section className="learn-block learn-overview"><h4>From the episode description</h4><p>{episode.summary}</p></section>}
   <div className="learn-placeholder" role="note"><strong>Placeholder for the content team</strong><p>Detailed takeaways for {who} have not been added yet. Add them in <code>src/learnings.ts</code> under video id <code>{episode.id}</code>: {learningSections.map(s=>s.title.toLowerCase()).join(', ')}.</p></div>
  </>}
 </div>;
}
