// GET /api/studio/slots: rooms already booked or held in the next 14 days.
import {busyRanges,db,json,BOOKING_DAYS,OPEN_HOUR,CLOSE_HOUR,packages,paymentsOn} from '../../server/studio.js';

export async function GET(){
  try{
    const rows=await busyRanges(db());
    const busy=rows.map((r:any)=>({resource:r.resource,starts_at:new Date(r.starts_at).toISOString(),ends_at:new Date(r.ends_at).toISOString()}));
    return json({days:BOOKING_DAYS,open:OPEN_HOUR,close:CLOSE_HOUR,packages:packages(),busy,mode:paymentsOn()?'pay':'request'});
  }catch(e){
    console.error('studio slots failed',e);
    return json({error:'Could not load availability. Please try again.'},500);
  }
}
