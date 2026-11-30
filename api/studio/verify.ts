// POST /api/studio/verify: the page reports a finished checkout; we check Razorpay's signature and confirm.
import {checkoutSignatureValid,db,json,markPaid,publicBooking,razorpayKeys} from '../../server/studio.js';
import {later,notifyBookingPaid} from '../../server/notify.js';

export async function POST(request:Request){
  const keys=razorpayKeys();
  if(!keys)return json({error:'Not configured.'},503);
  let body:any;
  try{body=await request.json()}catch{return json({error:'Bad request.'},400)}
  const {razorpay_order_id:orderId,razorpay_payment_id:paymentId,razorpay_signature:signature}=body??{};
  if(typeof orderId!=='string'||typeof paymentId!=='string'||!checkoutSignatureValid(orderId,paymentId,signature,keys.secret))
    return json({error:'We could not verify this payment. If money left your account, write to team@abtalks.in.'},400);
  try{
    const sql=db();
    const booking=await markPaid(sql,orderId,paymentId);
    if(!booking)return json({error:'Booking not found.'},404);
    later(notifyBookingPaid(sql,booking));
    return json({booking:publicBooking(booking)});
  }catch(e){
    console.error('studio verify failed',e);
    return json({error:'Payment received, but we could not confirm it yet. We will email you shortly.'},500);
  }
}
