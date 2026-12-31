import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const {EVENT,CATEGORIES,eventOver,normaliseRegistration,validateRegistration,joinUrlFrom}=await import('../src/event-rules.js');
const {eventConfirmedMail,eventReminderMail,eventJoinMail,teamLinkMissingMail}=await import('../server/mail.js');

const page=readFileSync(new URL('../public/event/index.html',import.meta.url),'utf8');
const good={name:'Asha Rao',email:' Asha@Example.com ',dial:'+91',phone:'98765 43210',category:'Student'};
const check=(x:object)=>Object.keys(validateRegistration(normaliseRegistration({...good,...x})));

test('the page and calendar file show the same time and choices as the rules',()=>{
  assert.ok(page.includes(`id="from" datetime="${EVENT.starts_at}">7:30 pm<`));
  assert.ok(page.includes(`id="to" datetime="${EVENT.ends_at}">9:30 pm<`));
  assert.deepEqual([...page.matchAll(/<option>([^<]+)<\/option>/g)].map(m=>m[1]),CATEGORIES);
  const ics=readFileSync(new URL('../public/event/roundtable.ics',import.meta.url),'utf8');
  const utc=(d:string)=>new Date(d).toISOString().replace(/[-:]|\.\d{3}/g,'');
  assert.ok(ics.includes(`DTSTART:${utc(EVENT.starts_at)}\r\nDTEND:${utc(EVENT.ends_at)}`));
});

test('nothing on the page depends on the old event site',()=>{
  for(const f of ['../public/event/index.html','../vercel.json','../src/router.tsx'])
    assert.ok(!readFileSync(new URL(f,import.meta.url),'utf8').includes('bigbets.ai'),f);
});

test('a complete registration passes and the email is tidied',()=>{
  assert.deepEqual(check({}),[]);
  assert.equal(normaliseRegistration(good).email,'asha@example.com');
  assert.deepEqual(check({dial:'+1',phone:'4155550123'}),[]);
});

test('bad details are refused, and phone numbers never accept letters',()=>{
  assert.deepEqual(check({name:'',email:'x',phone:'',category:'Other'}).sort(),['category','email','name','phone']);
  for(const phone of ['98765abcde','9876543210x','1234567890','+919876543210'])assert.deepEqual(check({phone}),['phone'],phone);
  assert.deepEqual(check({dial:'IN'}),['phone']);
  for(const email of ['a@b','a b@c.com','a@b.com,c@d.com','<a@b.com>'])assert.deepEqual(check({email}),['email'],email);
  assert.deepEqual(check({organization:'x'.repeat(121)}),['organization']);
  assert.deepEqual(Object.keys(validateRegistration(normaliseRegistration(null))).sort(),['category','email','name','phone']);
});

test('registration ends with the event, and only a full https link is accepted',()=>{
  assert.equal(eventOver(Date.parse(EVENT.ends_at)-1),false);assert.equal(eventOver(Date.parse(EVENT.ends_at)),true);
  assert.deepEqual(joinUrlFrom(' https://zoom.us/j/1?pwd=a '),{url:'https://zoom.us/j/1?pwd=a'});
  assert.deepEqual(joinUrlFrom(''),{url:null});
  for(const v of ['zoom.us/j/1','http://zoom.us/j/1','javascript:alert(1)'])assert.ok('error' in joinUrlFrom(v),v);
});

test('event emails carry the time and link, escape input and say when the link is still to come',()=>{
  const r={id:'e1',name:'<b>Asha</b> Rao',email:'asha@example.com'},link='https://zoom.us/j/1?pwd=a&x=1';
  const c=eventConfirmedMail(r,null);
  assert.equal(c.to,'asha@example.com');assert.match(c.text,/Sat, 30 Jan,? 2027, 7:30 PM to 9:30 PM IST/);
  assert.match(c.text,/We will email you the Zoom link/);assert.ok(!c.html.includes('<b>Asha'));assert.ok(!c.html.includes('Studio'));
  for(const m of [eventConfirmedMail(r,link),eventReminderMail(r,link),eventJoinMail(r,link)]){
    assert.ok(m.text.includes(link));assert.ok(m.html.includes('https://zoom.us/j/1?pwd=a&amp;x=1'));
  }
  assert.equal(eventJoinMail(r,link).id,eventJoinMail(r,link).id);
  assert.notEqual(eventJoinMail(r,link).id,eventJoinMail(r,link+'2').id);
  assert.match(teamLinkMissingMail(12,'2027-01-29','team@abtalks.in').text,/12 people/);
});
