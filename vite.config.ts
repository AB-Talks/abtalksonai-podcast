import { defineConfig, type Plugin } from 'vite';
import { BOOKING_DAYS, OPEN_HOUR, CLOSE_HOUR, PACKAGES, slotFor, customerFrom } from './server/studio.js';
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
export default defineConfig({ plugins:[react(),tailwindcss(),devStudioSlots,devStudioRequest], resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}}, build:{outDir:'dist',emptyOutDir:true} });
