import type {IncomingMessage,ServerResponse} from 'node:http';
import {createHash} from 'node:crypto';
import nodemailer from 'nodemailer';
import {CAMPUS_RECIPIENT,emailSubject,emailText,normalise,validateEnquiry,type CampusEnquiry} from '../src/campus-enquiry-rules.js';

/*
 * POST /api/campus-enquiry: validates a campus workshop enquiry and emails it to the team.
 * Settings come only from environment variables (see .env.example); nothing secret reaches the browser.
 * The duplicate and rate limits are held in memory, so they apply per running server instance.
 */
const MAX_BODY=10_000;
const WINDOW_MS=10*60*1000;
const MAX_PER_WINDOW=5;
const sends=new Map<string,{at:number;result:Promise<void>}>();
const hits=new Map<string,number[]>();

function reply(res:ServerResponse,status:number,body:object){
 res.statusCode=status;
 res.setHeader('Content-Type','application/json; charset=utf-8');
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.end(JSON.stringify(body));
}

async function readBody(req:IncomingMessage):Promise<unknown>{
 // Vercel may have parsed the body already; a local Node server has not.
 const parsed=(req as IncomingMessage&{body?:unknown}).body;
 if(parsed!==undefined){
  const text=typeof parsed==='string'?parsed:Buffer.isBuffer(parsed)?parsed.toString('utf8'):JSON.stringify(parsed);
  if(text.length>MAX_BODY)throw new Error('too large');
  return JSON.parse(text);
 }
 const chunks:Buffer[]=[];let size=0;
 for await(const chunk of req){size+=chunk.length;if(size>MAX_BODY)throw new Error('too large');chunks.push(chunk as Buffer)}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

/** Browsers send Origin on a POST; it must be this same site. */
function sameOrigin(req:IncomingMessage){
 const origin=req.headers.origin;if(!origin)return true;
 const host=String(req.headers['x-forwarded-host']||req.headers.host||'');
 try{return new URL(origin).host===host}catch{return false}
}

function tooMany(req:IncomingMessage){
 const ip=String(req.headers['x-forwarded-for']||'').split(',')[0].trim()||req.socket?.remoteAddress||'unknown';
 const now=Date.now(),recent=(hits.get(ip)||[]).filter(t=>now-t<WINDOW_MS);
 recent.push(now);hits.set(ip,recent);
 if(hits.size>5000)hits.clear();
 return recent.length>MAX_PER_WINDOW;
}

async function send(enquiry:CampusEnquiry){
 const host=process.env.SMTP_HOST||'smtp.gmail.com',port=Number(process.env.SMTP_PORT||465);
 const user=process.env.SMTP_USER!,pass=process.env.SMTP_PASS!;
 const local=host==='127.0.0.1'||host==='localhost';
 const transport=nodemailer.createTransport({host,port,secure:port===465,requireTLS:port!==465&&!local,auth:{user,pass},connectionTimeout:10_000,greetingTimeout:10_000,socketTimeout:15_000});
 const info=await transport.sendMail({
  from:{name:'ABTalksOnAI Website',address:process.env.SMTP_FROM||user},
  to:CAMPUS_RECIPIENT,
  subject:emailSubject(enquiry),
  text:emailText(enquiry),
 });
 if(!info.accepted?.length)throw new Error('recipient rejected');
}

export default async function handler(req:IncomingMessage,res:ServerResponse){
 if(req.method!=='POST'){res.setHeader('Allow','POST');return reply(res,405,{ok:false,error:'Method not allowed'})}
 if(!String(req.headers['content-type']||'').includes('application/json'))return reply(res,415,{ok:false,error:'Send JSON'});
 if(!sameOrigin(req))return reply(res,403,{ok:false,error:'Not allowed'});
 if(tooMany(req))return reply(res,429,{ok:false,error:'Too many attempts. Please wait a few minutes and try again.'});

 let raw:unknown;
 try{raw=await readBody(req)}catch{return reply(res,400,{ok:false,error:'The enquiry could not be read.'})}
 // Hidden field that people never see; only automated form fillers complete it.
 if((raw as {website?:unknown}|null)?.website)return reply(res,400,{ok:false,error:'The enquiry could not be accepted.'});

 const enquiry=normalise(raw);
 // The server may be a day ahead of the visitor, so "yesterday" here can still be their today.
 const now=Date.now(),day=24*60*60*1000;
 const errors=validateEnquiry(enquiry,new Date(now-day).toISOString().slice(0,10),new Date(now+732*day).toISOString().slice(0,10));
 if(Object.keys(errors).length)return reply(res,422,{ok:false,error:'Please check the highlighted fields.',errors});

 if(!process.env.SMTP_USER||!process.env.SMTP_PASS){
  console.error('campus-enquiry: email is not configured (set SMTP_USER and SMTP_PASS)');
  return reply(res,503,{ok:false,error:'Online enquiries are not available right now.'});
 }

 // The same enquiry sent twice (double click, retry after a slow reply) is emailed once.
 const key=createHash('sha256').update(JSON.stringify(enquiry).toLowerCase()).digest('hex');
 for(const[k,v]of sends)if(now-v.at>WINDOW_MS)sends.delete(k);
 let entry=sends.get(key);
 const duplicate=Boolean(entry);
 if(!entry){entry={at:now,result:send(enquiry)};sends.set(key,entry)}
 try{
  await entry.result;
  return reply(res,200,{ok:true,duplicate});
 }catch(error){
  sends.delete(key); // let the visitor try again
  const code=(error as {code?:string;responseCode?:number}).code||(error as Error).message;
  console.error('campus-enquiry: email delivery failed:',code,(error as {responseCode?:number}).responseCode||'');
  return reply(res,502,{ok:false,error:'We could not send your enquiry.'});
 }
}
