import { defineConfig, type Plugin } from 'vite';
import { BOOKING_DAYS, OPEN_HOUR, CLOSE_HOUR, PACKAGES, slotFor, customerFrom } from './server/studio.js';
import { offerFrom } from './server/offer.js';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';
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
// Local development only: a demo admin so the Offer section can be tried. The offer is kept in memory,
// the other admin lists are empty, and only this computer can use it. None of this runs on the live site.
const devOffer:Plugin={name:'dev-offer',apply:'serve',configureServer(server){
  let offer={enabled:true,text:'Your first podcast recording is completely free for 1 hour.'};
  server.middlewares.use((req,res,next)=>{
    const path=(req.url??'').split('?')[0];
    const send=(status:number,body:object)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(body))};
    if(path==='/api/studio/offer')return send(200,offer.enabled?offer:{enabled:false,text:''});
    if(!path.startsWith('/api/admin/'))return next();
    if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress??''))return send(403,{error:'The demo admin only works on this computer.'});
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
export default defineConfig({ plugins:[react(),tailwindcss(),devStudioSlots,devStudioRequest,devOffer], resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}}, build:{outDir:'dist',emptyOutDir:true} });
