// POST /api/studio/order: hold the slot for 15 minutes and open a Razorpay order for it.
import {createRazorpayOrder,customerFrom,db,expireHolds,json,razorpayKeys,slotFor,packages,paymentsOn,HOLD_MINUTES} from '../../server/studio.js';

export async function POST(request:Request){
  if(!paymentsOn())return json({error:'Online payment is paused. Send a booking request and our team will reach out.'},503);
  const keys=razorpayKeys();
  if(!keys)return json({error:'Online booking is not open yet. Write to team@abtalks.in.'},503);
  let body:any;
  try{body=await request.json()}catch{return json({error:'Bad request.'},400)}

  const slot=slotFor(body??{});
  if('error' in slot)return json({error:slot.error},400);
  const customer=customerFrom(body??{});
  if('error' in customer)return json({error:customer.error},400);
  const price=(packages() as any)[slot.package].price as number;

  const sql=db();
  let booking:any;
  try{
    await expireHolds(sql);
    [booking]=await sql`insert into studio_bookings (package, resource, starts_at, ends_at, name, email, phone, amount_inr, is_test)
      values (${slot.package}, ${slot.resource}, ${slot.starts_at.toISOString()}, ${slot.ends_at.toISOString()},
              ${customer.name}, ${customer.email}, ${customer.phone}, ${price}, ${keys.test})
      returning id`;
  }catch(e:any){
    if(e?.code==='23P01')return json({error:'Someone just took that time. Please choose another.'},409);
    console.error('studio hold failed',e);
    return json({error:'Could not hold your time. Please try again.'},500);
  }

  try{
    const order=await createRazorpayOrder(keys,{
      amountInr:price,
      receipt:`abt-studio-${booking.id.slice(0,8)}`,
      notes:{brand:'abtalks',product:'studio',booking:booking.id,package:slot.package,room:slot.resource,
        starts_at:slot.starts_at.toISOString(),name:customer.name,email:customer.email,phone:customer.phone}
    });
    await sql`update studio_bookings set razorpay_order_id=${order.id}, updated_at=now() where id=${booking.id}`;
    return json({bookingId:booking.id,orderId:order.id,amount:order.amount,currency:order.currency,keyId:keys.id,
      holdMinutes:HOLD_MINUTES,customer});
  }catch(e){
    await sql`update studio_bookings set status='failed', updated_at=now() where id=${booking.id}`;
    console.error('studio razorpay order failed',e);
    return json({error:'Payment could not start. Please try again.'},502);
  }
}
