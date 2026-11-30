// POST /api/razorpay/webhook: Razorpay's own word on a payment, in case the customer closes the page.
// The Razorpay account is shared with Klymb, so events for orders that are not Studio bookings are ignored.
import {db,json,markPaid,webhookSignatureValid} from '../../server/studio.js';
import {notifyBookingPaid} from '../../server/notify.js';

export async function POST(request:Request){
  const secret=process.env.RAZORPAY_WEBHOOK_SECRET;
  if(!secret)return json({error:'Not configured.'},500);
  const raw=await request.text();
  if(!webhookSignatureValid(raw,request.headers.get('x-razorpay-signature'),secret))return json({error:'Bad signature.'},400);
  let event:any;
  try{event=JSON.parse(raw)}catch{return json({error:'Bad JSON.'},400)}

  const payment=event?.payload?.payment?.entity;
  const refund=event?.payload?.refund?.entity;
  const brand=payment?.notes?.brand??event?.payload?.order?.entity?.notes?.brand;
  try{
    const sql=db();
    if((event.event==='payment.captured'||event.event==='order.paid')&&payment?.order_id){
      // Klymb's orders carry no Studio booking, so markPaid finds nothing for them either way.
      if(brand&&brand!=='abtalks')return json({ok:true,ignored:true});
      const booking=await markPaid(sql,payment.order_id,payment.id);
      // Razorpay waits for this reply, so the emails are sent before answering; a failed mail is retried later.
      await notifyBookingPaid(sql,booking).catch(e=>console.error('studio notify failed',e));
    }else if(event.event==='refund.processed'&&refund?.payment_id){
      await sql`update studio_bookings set status='refunded', updated_at=now() where razorpay_payment_id=${refund.payment_id}`;
    }
    return json({ok:true});
  }catch(e){
    console.error('studio webhook failed',event?.event,e);
    return json({error:'Retry'},500); // Razorpay retries non-2xx
  }
}
