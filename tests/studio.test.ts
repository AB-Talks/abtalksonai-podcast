import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {slotFor,customerFrom,checkoutSignatureValid,webhookSignatureValid,indiaDate,resourceFor} from '../server/studio.js';

// 1 Dec 2026, 08:00 in India
const now=new Date('2026-12-01T02:30:00Z');

test('a Record slot maps to one hour in the chosen set, in India time',()=>{
  const s:any=slotFor({pkg:'record',set:'2',date:'2026-12-01',hour:10},now);
  assert.equal(s.resource,'set-2');
  assert.equal(s.starts_at.toISOString(),'2026-12-01T04:30:00.000Z');
  assert.equal(s.ends_at.toISOString(),'2026-12-01T05:30:00.000Z');
});

test('Full Production takes two hours and must end by 10 PM',()=>{
  assert.equal((slotFor({pkg:'full',set:'1',date:'2026-12-02',hour:20},now) as any).ends_at.toISOString(),'2026-12-02T16:30:00.000Z');
  assert.ok('error' in slotFor({pkg:'full',set:'1',date:'2026-12-02',hour:21},now));
});

test('an office day runs 9 AM to 10 PM in the office',()=>{
  const s:any=slotFor({pkg:'office',date:'2026-12-03'},now);
  assert.equal(s.resource,'office');
  assert.equal(s.starts_at.toISOString(),'2026-12-03T03:30:00.000Z');
  assert.equal(s.ends_at.toISOString(),'2026-12-03T16:30:00.000Z');
});

test('past, too-soon, out-of-hours and far-off slots are refused',()=>{
  assert.ok('error' in slotFor({pkg:'record',set:'1',date:'2026-11-30',hour:10},now));
  assert.ok(!('error' in slotFor({pkg:'office',date:'2026-12-01'},now))); // 8 AM: today's office day still open
  assert.ok('error' in slotFor({pkg:'office',date:'2026-12-01'},new Date('2026-12-01T04:00:00Z'))); // 9:30 AM: already started
  assert.ok('error' in slotFor({pkg:'record',set:'1',date:'2026-12-01',hour:8},now));
  assert.ok('error' in slotFor({pkg:'record',set:'1',date:'2026-12-15',hour:10},now));
  assert.ok(!('error' in slotFor({pkg:'record',set:'1',date:'2026-12-14',hour:10},now)));
  assert.ok('error' in slotFor({pkg:'record',set:'3',date:'2026-12-02',hour:10},now));
  assert.ok('error' in slotFor({pkg:'vip',set:'1',date:'2026-12-02',hour:10},now));
  assert.ok('error' in slotFor({pkg:'record',set:'1',date:'2026-12-02',hour:'10.5'},now));
});

test('India date rolls over at midnight IST, not UTC',()=>{
  assert.equal(indiaDate(new Date('2026-11-30T18:29:00Z')),'2026-11-30');
  assert.equal(indiaDate(new Date('2026-11-30T18:31:00Z')),'2026-12-01');
  assert.equal(resourceFor('office','2'),'office');
});

test('customer details are cleaned and checked',()=>{
  assert.deepEqual(customerFrom({name:'  Asha  Rao ',email:' Asha@Example.com',phone:'+91 98765-43210'}),{name:'Asha Rao',email:'asha@example.com',phone:'+919876543210'});
  assert.ok('error' in customerFrom({name:'A',email:'a@b.co',phone:'9876543210'}));
  assert.ok('error' in customerFrom({name:'Asha',email:'nope',phone:'9876543210'}));
  assert.ok('error' in customerFrom({name:'Asha',email:'a@b.co',phone:'12345'}));
});

test('Razorpay signatures are checked',()=>{
  const sig=createHmac('sha256','s3cret').update('order_1|pay_1').digest('hex');
  assert.ok(checkoutSignatureValid('order_1','pay_1',sig,'s3cret'));
  assert.ok(!checkoutSignatureValid('order_1','pay_2',sig,'s3cret'));
  assert.ok(!checkoutSignatureValid('order_1','pay_1',undefined,'s3cret'));
  const body='{"event":"payment.captured"}';
  assert.ok(webhookSignatureValid(body,createHmac('sha256','wh').update(body).digest('hex'),'wh'));
  assert.ok(!webhookSignatureValid(body,'00','wh'));
});

test('a test price applies to every package and is ignored when unset or invalid',async()=>{
  const {packages,PACKAGES}=await import('../server/studio.js');
  assert.equal(packages({}).record.price,999);
  assert.equal(packages({STUDIO_TEST_PRICE_INR:'abc'}).full.price,3999);
  assert.equal(packages({STUDIO_TEST_PRICE_INR:'0'}).office.price,2500);
  const t=packages({STUDIO_TEST_PRICE_INR:'1'});
  assert.deepEqual([t.record.price,t.full.price,t.office.price],[1,1,1]);
  assert.equal(PACKAGES.full.price,3999);
});
