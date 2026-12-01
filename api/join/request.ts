// POST /api/join/request: the Join Us form. Saved for the admin, then the team alert email.
import {db,json} from '../../server/studio.js';
import {later,notifyJoin} from '../../server/notify.js';
import {normaliseJoin,normaliseLinkedIn,validateJoin} from '../../src/join-rules.js';

const DAY=24*60*60*1000;

function sameOrigin(request:Request){
  const origin=request.headers.get('origin');if(!origin)return true;
  const host=request.headers.get('x-forwarded-host')||request.headers.get('host')||'';
  try{return new URL(origin).host===host}catch{return false}
}

export async function POST(request:Request){
  if(!sameOrigin(request))return json({ok:false,error:'Not allowed'},403);
  const raw=await request.text();
  if(raw.length>10_000)return json({ok:false,error:'Your details could not be read.'},400);
  let body:any;
  try{body=JSON.parse(raw)}catch{return json({ok:false,error:'Your details could not be read.'},400)}
  if(body?.website)return json({ok:false,error:'Your details could not be accepted.'},400); // filled only by bots

  const j=normaliseJoin(body);
  const now=Date.now();
  const errors=validateJoin(j,new Date(now-DAY).toISOString().slice(0,10),new Date(now+367*DAY).toISOString().slice(0,10));
  if(Object.keys(errors).length)return json({ok:false,error:'Please check the highlighted fields.',errors},422);
  const linkedin=normaliseLinkedIn(j.linkedin);

  try{
    const sql=db();
    const recent=await sql`select id from join_requests where phone=${j.phone} and lower(linkedin)=lower(${linkedin})
      and created_at > now() - interval '1 day' limit 1`;
    if(recent.length)return json({ok:true,duplicate:true});
    const [row]=await sql`insert into join_requests (name, linkedin, dates, dial, phone, location, mode)
      values (${j.name}, ${linkedin}, ${j.dates}::date[], ${j.dial}, ${j.phone}, ${j.location}, ${j.mode}) returning *`;
    later(notifyJoin(sql,row));
    return json({ok:true,duplicate:false});
  }catch(err){
    console.error('join request failed',err);
    return json({ok:false,error:'We could not send your details.'},500);
  }
}
