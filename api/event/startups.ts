// GET /api/event/startups: the Startups Fair cards with their like counts.
// POST {id, liked}: like or unlike one. One like per browser, kept in event_startup_likes.
import {randomUUID} from 'node:crypto';
import {db,json} from '../../server/studio.js';
import {cookieValue} from '../../server/admin.js';
import {EVENT} from '../../src/event-rules.js';

const COOKIE='abt_visitor';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const listed=(sql:any)=>sql`select id, name, domain, description, video from event_startups where event=${EVENT.id} order by position, name`;
const visitorOf=(request:Request)=>{const v=cookieValue(request,COOKIE);return v&&UUID.test(v)?v:null};

export async function GET(request:Request){
  let startups:any[];
  try{startups=await listed(db())}
  catch(e){console.error('startup list failed',e);return json({error:'We could not load the startups.'},500)}
  try{
    const rows=await db()`select startup, count(*)::int as likes, bool_or(visitor=${visitorOf(request)??''}) as liked
      from event_startup_likes where event=${EVENT.id} group by startup`;
    return json({startups:startups.map(s=>{const r=rows.find((x:any)=>x.startup===s.id);return {...s,likes:r?.likes??0,liked:!!r?.liked}})});
  }catch(e){
    console.error('startup likes failed',e);
    // still list the companies, with no number rather than a wrong one
    return json({startups:startups.map(s=>({...s,likes:null,liked:false}))});
  }
}

export async function POST(request:Request){
  const origin=request.headers.get('origin'),host=request.headers.get('x-forwarded-host')||request.headers.get('host')||'';
  if(origin){let same=false;try{same=new URL(origin).host===host}catch{}if(!same)return json({error:'Not allowed'},403)}
  let body:any;
  try{body=JSON.parse((await request.text()).slice(0,500))}catch{return json({error:'Bad request.'},400)}
  const id=String(body?.id??'');
  if(!id||typeof body.liked!=='boolean')return json({error:'Bad request.'},400);
  const visitor=visitorOf(request)??randomUUID();
  try{
    const sql=db();
    if(!(await listed(sql)).some((s:any)=>s.id===id))return json({error:'Bad request.'},400);
    if(body.liked)await sql`insert into event_startup_likes (event, startup, visitor) values (${EVENT.id}, ${id}, ${visitor}) on conflict do nothing`;
    else await sql`delete from event_startup_likes where event=${EVENT.id} and startup=${id} and visitor=${visitor}`;
    const [row]=await sql`select count(*)::int as likes from event_startup_likes where event=${EVENT.id} and startup=${id}`;
    const res=json({likes:row.likes,liked:body.liked});
    res.headers.append('Set-Cookie',`${COOKIE}=${visitor}; Path=/api/event/startups; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000`);
    return res;
  }catch(e){
    console.error('startup like failed',e);
    return json({error:'We could not save your like.'},500);
  }
}
