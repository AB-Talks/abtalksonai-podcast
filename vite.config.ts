import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';
// Vercel runs api/*.ts in production. The dev server does not, so this serves the enquiry endpoint locally
// with the email settings from .env.local (server side only; they are never bundled).
const campusEnquiryDev = (): Plugin => ({
  name: 'campus-enquiry-dev',
  apply: 'serve',
  configureServer(server) {
    const env = loadEnv(server.config.mode, server.config.root, 'SMTP_');
    Object.assign(process.env, env);
    server.middlewares.use('/api/campus-enquiry', (req, res, next) => {
      server.ssrLoadModule('/api/campus-enquiry.ts').then(module => module.default(req, res)).catch(next);
    });
  },
});
export default defineConfig({ plugins:[react(),tailwindcss(),campusEnquiryDev()], resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}}, build:{outDir:'dist',emptyOutDir:true} });
