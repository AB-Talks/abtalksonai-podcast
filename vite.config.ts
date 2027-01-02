import { defineConfig, type Plugin } from 'vite';
import { BOOKING_DAYS, OPEN_HOUR, CLOSE_HOUR, PACKAGES, slotFor, customerFrom } from './server/studio.js';
import { offerFrom } from './server/offer.js';
import { normaliseRegistration, validateRegistration, passwordError } from './src/event-rules.js';
import { guestFrom, startupFrom } from './src/event-content-rules.js';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';
import { readFileSync } from 'node:fs';
// Local development only: `vite` does not run api/, so the Studio calendar gets sample availability (nothing booked).
const devStudioSlots:Plugin={name:'dev-studio-slots',apply:'serve',configureServer(server){
  server.middlewares.use('/api/studio/slots',(_req,res)=>{
    res.setHeader('Content-Type','application/json');
    res.end(JSON.stringify({days:BOOKING_DAYS,open:OPEN_HOUR,close:CLOSE_HOUR,packages:PACKAGES,busy:[],mode:'request'}));
  });
}};
// Local development only: answers a booking request with the real validation rules. Nothing is saved or emailed.
const devStudioRequest:Plugin={name:'dev-studio-request',apply:'serve',configureServer(server){
  server.middlewares.use('/api/studio/request',(req,res)=>{
    const send=(status:number,body:object)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(body))};
    if(req.method!=='POST')return send(405,{error:'Method not allowed.'});
    let raw='';
    req.on('data',chunk=>{raw+=chunk});
    req.on('end',()=>{
      let body:any;
      try{body=JSON.parse(raw)??{}}catch{return send(400,{error:'Bad request.'})}
      const slot=slotFor(body);
      if('error' in slot)return send(400,{error:slot.error});
      const customer=customerFrom(body);
      if('error' in customer)return send(400,{error:customer.error});
      send(200,{ok:true,id:'local-test'});
    });
  });
}};
// Local development only: lets the event registration and join screen be tried. Nothing is saved or emailed,
// and "join" goes to Zoom's public test page instead of the real meeting.
const devEvent:Plugin={name:'dev-event',apply:'serve',configureServer(server){
  const users=new Map<string,string>(); // demo accounts, forgotten when the server restarts
  server.middlewares.use((req,res,next)=>{
    const path=(req.url??'').split('?')[0];
    const send=(status:number,body:object)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(body))};
    if(path==='/api/event/join')return send(200,/(^|; )abt_event_dev=1/.test(req.headers.cookie??'')?{state:'join',url:'https://zoom.us/test'}:{state:'register'});
    if(path==='/api/event/login'){
      let text='';
      req.on('data',chunk=>{text+=chunk});
      req.on('end',()=>{
        let body:any;
        try{body=JSON.parse(text)}catch{return send(400,{error:'Bad request.'})}
        const saved=users.get(String(body.email??'').trim().toLowerCase());
        if(saved===undefined||saved!==body.password)return send(401,{ok:false,error:'That email and password do not match.'});
        res.setHeader('Set-Cookie','abt_event_dev=1; Path=/api/event; HttpOnly; SameSite=Lax');
        send(200,{ok:true});
      });
      return;
    }
    if(path!=='/api/event/register')return next();
    if(req.method==='GET')return send(200,{open:true});
    let raw='';
    req.on('data',chunk=>{raw+=chunk});
    req.on('end',()=>{
      let body:unknown;
      try{body=JSON.parse(raw)}catch{return send(400,{error:'Bad request.'})}
      const details=normaliseRegistration(body),errors:Record<string,string>=validateRegistration(details);
      const password=String((body as any)?.password??''),weak=passwordError(password);
      if(weak)errors.password=weak;
      if(Object.keys(errors).length)return send(422,{ok:false,error:'Please check the highlighted fields.',errors});
      const saved=users.get(details.email);
      if(saved!==undefined&&saved!==password)return send(200,{ok:true,signedIn:false});
      users.set(details.email,password);
      res.setHeader('Set-Cookie','abt_event_dev=1; Path=/api/event; HttpOnly; SameSite=Lax');
      send(200,{ok:true,signedIn:true});
    });
  });
}};
// Local development only: what the demo super admin saves. Empty again when the server restarts.
// the demo guest list starts with the guests written in the page, as the real one does (migration 008)
const unescape=(t:string)=>t.replace(/&amp;/g,'&');
const pageGuests=[...readFileSync(fileURLToPath(new URL('./public/event/index.html',import.meta.url)),'utf8')
  .matchAll(/<li(?: data-country="([^"]*)")?>(?:<a href="([^"]+)"[^>]*>|<div>)<img src="([^"]+)"[^>]*><b>([^<]+)<\/b><span>([^<]+)<\/span><span>([^<]+)<\/span>/g)]
  .map(([,country='',linkedin='',photo,name,role,company],i)=>({id:'g'+i,country,linkedin,photo,name:unescape(name),role:unescape(role),company:unescape(company),position:(i+1)*10}));
const demo:{guests:any[];startups:any[]}={guests:pageGuests,startups:[]};
const byOrder=(a:any,b:any)=>a.position-b.position||a.name.localeCompare(b.name);
// Local development only: the Startups Fair with likes kept in memory.
const devStartups:Plugin={name:'dev-startups',apply:'serve',configureServer(server){
  const likes=new Map<string,Set<string>>();
  server.middlewares.use('/api/event/startups',(req,res)=>{
    const send=(status:number,body:object)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(body))};
    const visitor=/(?:^|; )abt_visitor_dev=([\w-]+)/.exec(req.headers.cookie??'')?.[1]??Math.random().toString(36).slice(2);
    const of=(id:string)=>{if(!likes.has(id))likes.set(id,new Set());return likes.get(id)!};
    if(req.method==='GET')return send(200,{startups:demo.startups.map(s=>({...s,likes:of(s.id).size,liked:of(s.id).has(visitor)}))});
    let raw='';
    req.on('data',chunk=>{raw+=chunk});
    req.on('end',()=>{
      let body:any;
      try{body=JSON.parse(raw)}catch{return send(400,{error:'Bad request.'})}
      if(!demo.startups.some(s=>s.id===body?.id))return send(400,{error:'Bad request.'});
      body.liked?of(body.id).add(visitor):of(body.id).delete(visitor);
      res.setHeader('Set-Cookie',`abt_visitor_dev=${visitor}; Path=/api/event/startups; HttpOnly; SameSite=Lax; Max-Age=31536000`);
      send(200,{likes:of(body.id).size,liked:!!body.liked});
    });
  });
}};
// Local development only: a demo admin so the Offer section can be tried. The offer is kept in memory,
// the other admin lists are empty, and only this computer can use it. None of this runs on the live site.
const devOffer:Plugin={name:'dev-offer',apply:'serve',configureServer(server){
  server.middlewares.use('/api/event/guests',(_req,res)=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify({guests:demo.guests}))});
  let offer={enabled:true,text:'Your first podcast recording is completely free for 1 hour.'};
  server.middlewares.use((req,res,next)=>{
    const path=(req.url??'').split('?')[0];
    const send=(status:number,body:object)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(body))};
    if(path==='/api/studio/offer')return send(200,offer.enabled?offer:{enabled:false,text:''});
    if(!path.startsWith('/api/admin/'))return next();
    if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress??''))return send(403,{error:'The demo admin only works on this computer.'});
    if(path==='/api/admin/session')return send(200,{email:'local-demo',super:true});
    if(path==='/api/admin/content'){
      if(req.method==='GET')return send(200,demo);
      let text='';
      req.on('data',chunk=>{text+=chunk});
      req.on('end',()=>{
        let body:any;
        try{body=JSON.parse(text)}catch{return send(400,{error:'Bad request.'})}
        const list=body.kind==='guest'?demo.guests:demo.startups,at=list.findIndex(x=>x.id===body.id);
        if(req.method==='DELETE'){if(at>=0)list.splice(at,1);return send(200,{ok:true})}
        const checked:any=body.kind==='guest'?guestFrom(body):startupFrom(body);
        if(checked.error)return send(400,{error:checked.error});
        const item={...checked.item,id:body.id??Math.random().toString(36).slice(2)};
        if(at>=0)list[at]=item;else list.push(item);
        list.sort(byOrder);
        send(200,{id:item.id});
      });
      return;
    }
    if(path!=='/api/admin/offer'){
      if(req.method!=='GET')return send(405,{error:'Not available in the local demo.'});
      return send(200,{email:'local-demo',bookings:[],requests:[],guests:[],enquiries:[],stats:{upcoming:0,month_revenue:0,needs_refund:0,new_count:0,total:0}});
    }
    if(req.method==='GET')return send(200,{offer});
    if(req.method!=='PATCH')return send(405,{error:'Method not allowed.'});
    let raw='';
    req.on('data',chunk=>{raw+=chunk});
    req.on('end',()=>{
      let body:any;
      try{body=JSON.parse(raw)}catch{return send(400,{error:'Bad request.'})}
      const next=offerFrom(body);
      if('error' in next)return send(400,{error:next.error});
      offer={enabled:next.enabled,text:next.text};
      send(200,{offer});
    });
  });
}};
export default defineConfig({ plugins:[react(),tailwindcss(),devStudioSlots,devStudioRequest,devOffer, devEvent, devStartups], resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}}, build:{outDir:'dist',emptyOutDir:true} });
