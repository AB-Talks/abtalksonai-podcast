import {Component,useEffect,useState,type ReactNode} from 'react';
import {RotateCw,WifiOff,X} from 'lucide-react';

/** If a page fails to draw, say so in plain words and offer a way out instead of a blank screen. */
export class PageErrorBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true}}
 render(){
  if(!this.state.failed)return this.props.children;
  return <div className="page-error page-wrap" role="alert">
   <h1>This page didn&rsquo;t load properly.</h1>
   <p>Something went wrong while showing it. Reloading usually fixes this; you can also go back to the homepage.</p>
   <div><button type="button" className="btn btn-gold" onClick={()=>location.reload()}><RotateCw size={15} aria-hidden="true"/> Reload page</button><a className="btn btn-outline" href="/">Go to homepage</a></div>
  </div>;
 }
}

const PLACEHOLDER='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="#E5E5E7"/><text x="160" y="95" text-anchor="middle" font-family="Arial" font-size="15" fill="#555555">Image unavailable</text></svg>');

/** Any picture that fails shows a labelled placeholder, and is tried again when the connection returns. */
function useImageFallback(){
 useEffect(()=>{
  const failed=(event:Event)=>{
   const img=event.target;
   if(!(img instanceof HTMLImageElement)||img.dataset.original||!img.getAttribute('src'))return;
   img.dataset.original=img.getAttribute('src')!;img.src=PLACEHOLDER;
  };
  const retry=()=>document.querySelectorAll<HTMLImageElement>('img[data-original]').forEach(img=>{const src=img.dataset.original!;delete img.dataset.original;img.src=src});
  document.addEventListener('error',failed,true);addEventListener('online',retry);
  return()=>{document.removeEventListener('error',failed,true);removeEventListener('online',retry)};
 },[]);
}

/** Short messages about things the visitor cannot otherwise see: no connection, or a broken episode link. */
export function SiteNotices({knownEpisode}:{knownEpisode:(id:string)=>boolean}){
 useImageFallback();
 const [offline,setOffline]=useState(()=>!navigator.onLine);
 const [badLink,setBadLink]=useState(false);
 useEffect(()=>{
  const off=()=>setOffline(true),on=()=>setOffline(false);
  addEventListener('offline',off);addEventListener('online',on);
  return()=>{removeEventListener('offline',off);removeEventListener('online',on)};
 },[]);
 // Wait a moment so the live episode list can arrive before calling a shared link broken.
 useEffect(()=>{
  const id=new URLSearchParams(location.search).get('episode');if(!id)return;
  const t=setTimeout(()=>setBadLink(!knownEpisode(id)),3000);return()=>clearTimeout(t);
 },[knownEpisode]);
 return <div className="site-notices" aria-live="polite">
  {offline&&<p className="site-notice"><WifiOff size={17} aria-hidden="true"/><span>You&rsquo;re offline. Videos and new episodes need an internet connection; reconnect to continue.</span></p>}
  {badLink&&<p className="site-notice"><span>We couldn&rsquo;t find the episode in that link. It may be mistyped or no longer listed. <a href="/conversations">Browse all conversations</a></span><button type="button" aria-label="Dismiss message" onClick={()=>setBadLink(false)}><X size={16} aria-hidden="true"/></button></p>}
 </div>;
}
