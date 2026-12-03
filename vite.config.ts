import { defineConfig, type Plugin } from 'vite';
import { BOOKING_DAYS, OPEN_HOUR, CLOSE_HOUR, PACKAGES } from './server/studio.js';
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
export default defineConfig({ plugins:[react(),tailwindcss(),devStudioSlots], resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}}, build:{outDir:'dist',emptyOutDir:true} });
