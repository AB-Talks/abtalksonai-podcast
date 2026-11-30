import test from 'node:test';
import assert from 'node:assert/strict';
process.env.ADMIN_EMAILS=' Owner@Example.com , team@example.com';
process.env.ADMIN_SESSION_SECRET='test-session-secret-0123456789abcdef';
const {isAdminEmail,sessionToken,readSession,hashCode,newCode,sameHash}=await import('../server/admin.js');
const {bookingConfirmedMail,teamBookingMail,guestThanksMail,teamEmails,whenText,esc}=await import('../server/mail.js');

test('only listed emails are admins, in any case',()=>{
  assert.ok(isAdminEmail('owner@example.com'));
  assert.ok(isAdminEmail(' TEAM@example.com '));
  assert.ok(!isAdminEmail('someone@example.com'));
});

test('a session lasts 7 days, cannot be forged, and ends when the email is removed',()=>{
  const now=Date.parse('2026-12-01T00:00:00Z');
  const t=sessionToken('owner@example.com',now);
  assert.equal(readSession(t,now+864e5),'owner@example.com');
  assert.equal(readSession(t,now+8*864e5),null);
  const [p]=t.split('.');
  const forged=Buffer.from(JSON.stringify({e:'owner@example.com',x:now+99*864e5})).toString('base64url')+'.'+t.split('.')[1];
  assert.equal(readSession(forged,now),null);
  assert.equal(readSession(p+'.x',now),null);
  process.env.ADMIN_EMAILS='team@example.com';
  assert.equal(readSession(t,now+864e5),null);
  process.env.ADMIN_EMAILS='owner@example.com,team@example.com';
});

test('login codes are 6 digits and hashed per email',()=>{
  const c=newCode();
  assert.match(c,/^\d{6}$/);
  assert.ok(sameHash(hashCode('a@b.co',c),hashCode('A@B.co',c)));
  assert.ok(!sameHash(hashCode('a@b.co',c),hashCode('x@b.co',c)));
});

const booking={id:'1be69cde-1a3f-407f-bf27-07eb5b94a8e5',package:'full',resource:'set-2',starts_at:'2026-12-01T05:30:00.000Z',ends_at:'2026-12-01T07:30:00.000Z',
  name:'Kabir <script>',email:'k@example.com',phone:'9876543210',amount_inr:3999,status:'paid',is_test:false};

test('booking emails show India time and escape customer text',()=>{
  assert.match(whenText(booking),/1 Dec.*11:00 AM to 1:00 PM/);
  const m=bookingConfirmedMail(booking);
  assert.equal(m.to,'k@example.com');
  assert.equal(m.id,'studio-confirmed-'+booking.id);
  assert.ok(m.essential);
  assert.ok(!m.html.includes('<script>'));
  assert.ok(m.html.includes('₹3,999'));
});

test('a late payment alert asks the team to refund',()=>{
  const m=teamBookingMail({...booking,status:'conflict'},'team@example.com');
  assert.match(m.subject,/Refund needed/);
  assert.equal(m.id,`studio-team-${booking.id}-team@example.com`);
});

test('team alert list defaults to team@abtalks.in and drops repeats',()=>{
  assert.deepEqual(teamEmails({}),['team@abtalks.in']);
  assert.deepEqual(teamEmails({TEAM_ALERT_EMAILS:'A@x.com, a@x.com ,b@x.com'}),['a@x.com','b@x.com']);
  assert.equal(esc(`<a href="x">'`),'&lt;a href=&quot;x&quot;&gt;&#39;');
  assert.match(guestThanksMail({id:'g1',name:'Riya T',email:'r@x.com',guest:'Demis',reason:'…'}).subject,/Demis/);
});
