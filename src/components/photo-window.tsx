/**
 * "Fixed photo reveal" parallax: the photo stays still against the screen while this window onto it
 * scrolls past, so the sections around it appear to slide over the picture. Styles are in photo-window.css.
 * It is decorative, so it has no text and is hidden from screen readers.
 */
export function PhotoWindow({src,position='50% 50%',className=''}:{src:string;/** Which part of the photo to keep when the screen crops it. */position?:string;className?:string}){
 return <div className={`pfx ${className}`} aria-hidden="true"><img src={src} alt="" loading="lazy" decoding="async" style={{objectPosition:position}}/></div>;
}
