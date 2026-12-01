// POST /api/campus-enquiry: the "Plan a campus workshop" form. Saved for the admin, then the team alert email.
import {db,json} from '../server/studio.js';
import {later,notifyCampus} from '../server/notify.js';
import {normalise,validateEnquiry} from '../src/campus-enquiry-rules.js';

const DAY=24*60*60*1000;

/** Browsers send Origin on a POST; when they do, it must be this same site. */
function sameOrigin(request:Request){
  const origin=request.headers.get('origin');if(!origin)return true;
  const host=request.headers.get('x-forwarded-host')||request.headers.get('host')||'';
  try{return new URL(origin).host===host}catch{return false}
}

export async function POST(request:Request){
  if(!sameOrigin(request))return json({ok:false,error:'Not allowed'},403);
  const raw=await request.text();
  if(raw.length>10_000)return json({ok:false,error:'The enquiry could not be read.'},400);
  let body:any;
  try{body=JSON.parse(raw)}catch{return json({ok:false,error:'The enquiry could not be read.'},400)}
  // Hidden field that people never see; only automated form fillers complete it.
  if(body?.website)return json({ok:false,error:'The enquiry could not be accepted.'},400);

  const e=normalise(body);
  // The server may be a day ahead of the visitor, so "yesterday" here can still be their today.
  const now=Date.now();
  const errors=validateEnquiry(e,new Date(now-DAY).toISOString().slice(0,10),new Date(now+732*DAY).toISOString().slice(0,10));
  if(Object.keys(errors).length)return json({ok:false,error:'Please check the highlighted fields.',errors},422);

  try{
    const sql=db();
    // The same enquiry sent twice (double click, retry after a slow reply) is saved once.
    const recent=await sql`select id from campus_enquiries where phone=${e.phone} and lower(institute)=lower(${e.institute})
      and preferred_date=${e.date} and created_at > now() - interval '1 day' limit 1`;
    if(recent.length)return json({ok:true,duplicate:true});
    const [row]=await sql`insert into campus_enquiries (name, institute, dial, phone, preferred_date, mode)
      values (${e.name}, ${e.institute}, ${e.dial}, ${e.phone}, ${e.date}, ${e.mode}) returning *`;
    later(notifyCampus(sql,row));
    return json({ok:true,duplicate:false});
  }catch(err){
    console.error('campus enquiry failed',err);
    return json({ok:false,error:'We could not send your enquiry.'},500);
  }
}
