import type {SocialLink} from '../guest-linkedin';

const marks={
 LinkedIn:'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zm1.782 13.019H3.555V9h3.564v11.452z',
 X:'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
};

/** Rounded gold square with the white LinkedIn or X mark. Shown only when a profile URL is known. */
export function SocialBadge({url,name,network,tabIndex}:SocialLink&{tabIndex?:number}){
 return <a className="li-badge" href={url} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${name}'s ${network} profile`} title={`${name} on ${network}`} tabIndex={tabIndex} onClick={e=>e.stopPropagation()}>
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d={marks[network]}/></svg>
 </a>;
}
