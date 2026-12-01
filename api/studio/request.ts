// POST /api/studio/request: while online payment is off, the customer asks for a time and the team calls back.
// Saved for the admin, then "we will reach out" to the customer and an alert to the team. The slot is not held.
import {busyRanges,customerFrom,db,json,packages,slotFor} from '../../server/studio.js';
import {later,notifyStudioRequest} from '../../server/notify.js';

export async function POST(request:Request){
  let body:any;
  try{body=await request.json()}catch{return json({error:'Bad request.'},400)}
  if(body?.website)return json({ok:true}); // filled only by bots
  const slot=slotFor(body??{});
  if('error' in slot)return json({error:slot.error},400);
  const customer=customerFrom(body??{});
  if('error' in customer)return json({error:customer.error},400);
  const price=(packages() as any)[slot.package].price as number;
  try{
    const sql=db();
    // A time already paid for or held is not offered; ask for another.
    const busy=await busyRanges(sql);
    const s=slot.starts_at.getTime(),e=slot.ends_at.getTime();
    if(busy.some((b:any)=>b.resource===slot.resource&&new Date(b.starts_at).getTime()<e&&new Date(b.ends_at).getTime()>s))
      return json({error:'That time is already booked. Please choose another.'},409);
    // The same request sent twice (double click, retry) is saved once.
    const [dup]=await sql`select * from studio_requests where email=${customer.email} and starts_at=${slot.starts_at.toISOString()}
      and resource=${slot.resource} and created_at > now() - interval '1 day' limit 1`;
    if(dup)return json({ok:true,id:dup.id});
    const [row]=await sql`insert into studio_requests (package, resource, starts_at, ends_at, name, email, phone, amount_inr)
      values (${slot.package}, ${slot.resource}, ${slot.starts_at.toISOString()}, ${slot.ends_at.toISOString()},
              ${customer.name}, ${customer.email}, ${customer.phone}, ${price}) returning *`;
    later(notifyStudioRequest(sql,row));
    return json({ok:true,id:row.id});
  }catch(e){
    console.error('studio request failed',e);
    return json({error:'Could not send your request. Please try again or write to team@abtalks.in.'},500);
  }
}
