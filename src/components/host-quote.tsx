import {episodes} from '../episodes';
import {guestDirectory} from '../guests';
import {Signature} from './site';

/** Anil's quote beside the show's headline numbers. Shared by the homepage and Meet Anil. */
export function HostQuote(){
 return <section className="cream-section"><div className="page-wrap host-quote">
  <blockquote className="pull-quote"><span className="quote-mark" aria-hidden="true">“</span><p>AI is not a feature. It’s a new operating model.</p><footer><Signature/></footer></blockquote>
  <div className="host-facts"><div><strong>{episodes.length}</strong><span>Featured conversations</span></div><div><strong>{guestDirectory.length}</strong><span>Guests in conversation</span></div><div><strong>{new Set(episodes.map(e=>e.topic)).size}</strong><span>Themes, from AI at work to human stories</span></div></div>
 </div></section>;
}
