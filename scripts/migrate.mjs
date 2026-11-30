// Applies db/migrations/*.sql in order. Every file is written to be safe to run again.
// Usage: node --env-file=.env.local scripts/migrate.mjs
import {readdir,readFile} from 'node:fs/promises';
import {neon} from '@neondatabase/serverless';

const url=process.env.DIRECT_URL||process.env.DATABASE_URL;
if(!url){console.error('Set DATABASE_URL (or DIRECT_URL) first.');process.exit(1)}
const sql=neon(url);
const dir=new URL('../db/migrations/',import.meta.url);
for(const file of (await readdir(dir)).filter(f=>f.endsWith('.sql')).sort()){
  const text=await readFile(new URL(file,dir),'utf8');
  const statements=text.replace(/--.*$/gm,'').split(/;\s*$/m).map(s=>s.trim()).filter(Boolean);
  for(const statement of statements)await sql.query(statement);
  console.log('applied',file);
}
