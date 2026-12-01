import test from 'node:test';
import assert from 'node:assert/strict';
const {normaliseJoin,validateJoin,normaliseLinkedIn}=await import('../src/join-rules.js');
const {normalise,validateEnquiry}=await import('../src/campus-enquiry-rules.js');
const {teamCampusMail,teamJoinMail}=await import('../server/mail.js');

const join={name:'Asha Rao',linkedin:'linkedin.com/in/asha-rao',dates:['2027-01-10','2027-01-05'],dial:'+91',phone:'98765 43210',location:'Pune, India',mode:'Virtual'};

test('a complete Join Us request passes, with dates sorted and de-duplicated',()=>{
  const j=normaliseJoin({...join,dates:[...join.dates,'2027-01-05']});
  assert.deepEqual(j.dates,['2027-01-05','2027-01-10']);
  assert.deepEqual(validateJoin(j,'2026-12-01','2027-12-01'),{});
  assert.equal(normaliseLinkedIn(j.linkedin),'https://linkedin.com/in/asha-rao');
});

test('Join Us rejects a bad profile link, past or impossible dates, a bad phone and an unknown mode',()=>{
  const e=validateJoin(normaliseJoin({...join,linkedin:'https://example.com/me',dates:['2026-11-01'],phone:'12345',mode:'Phone'}),'2026-12-01','2027-12-01');
  assert.deepEqual(Object.keys(e).sort(),['dates','linkedin','mode','phone']);
  assert.ok(validateJoin(normaliseJoin({...join,dates:['2027-02-30']}),'2026-12-01','2027-12-01').dates);
  assert.ok(validateJoin(normaliseJoin({...join,dates:[]}),'2026-12-01','2027-12-01').dates);
  assert.ok(validateJoin(normaliseJoin({...join,dates:'2027-01-05'}),'2026-12-01','2027-12-01').dates);
});

test('a campus enquiry passes with a dial code and fails without one',()=>{
  const ok=normalise({name:'Dr Mehta',institute:'IIT Test',dial:'+91',phone:'9876543210',date:'2027-02-01',mode:'Offline'});
  assert.deepEqual(validateEnquiry(ok,'2026-12-01','2028-12-01'),{});
  assert.ok(validateEnquiry({...ok,dial:''},'2026-12-01','2028-12-01').phone);
});

test('team emails carry every detail, escape input, and use an id per row and recipient',()=>{
  const c=teamCampusMail({id:'c1',name:'Dr <b>Mehta</b>',institute:'IIT Test',dial:'+91',phone:'9876543210',preferred_date:new Date(2027,1,1),mode:'Offline'},'team@abtalks.in');
  assert.equal(c.id,'campus-team-c1-team@abtalks.in');
  assert.match(c.subject,/IIT Test/);
  assert.match(c.text,/1 February 2027/);
  assert.ok(c.html.includes('Dr &lt;b&gt;Mehta&lt;/b&gt;'));
  const j=teamJoinMail({id:'j1',...join,linkedin:'https://linkedin.com/in/asha-rao',dates:['2027-01-05','2027-01-10']},'team@abtalks.in');
  assert.equal(j.id,'join-team-j1-team@abtalks.in');
  assert.match(j.text,/Tue, 5 January 2027, Sun, 10 January 2027/);
  const k=teamJoinMail({id:'j2',...join,dates:[new Date(2027,0,15)]},'team@abtalks.in');
  assert.match(k.text,/Fri, 15 January 2027/);
  assert.ok(j.html.includes('href="https://linkedin.com/in/asha-rao"'));
});
