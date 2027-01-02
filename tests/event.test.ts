import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
const {EVENT,CATEGORIES,eventOver,normaliseRegistration,validateRegistration,joinUrlFrom}=await import('../src/event-rules.js');
const {guestFrom,startupFrom}=await import('../src/event-content-rules.js');
const {passCookie,passFrom}=await import('../server/event-pass.js');
const {sessionToken}=await import('../server/admin.js');
const {eventConfirmedMail,eventReminderMail,eventJoinMail,teamLinkMissingMail}=await import('../server/mail.js');

const page=readFileSync(new URL('../public/event/index.html',import.meta.url),'utf8');
const good={name:'Asha Rao',email:' Asha@Example.com ',dial:'+91',phone:'98765 43210',category:'Student'};
const check=(x:object)=>Object.keys(validateRegistration(normaliseRegistration({...good,...x})));

test('the page and calendar file show the same time and choices as the rules',()=>{
  assert.ok(page.includes(`id="from" datetime="${EVENT.starts_at}">7:30<`));
  assert.ok(page.includes(`id="to" datetime="${EVENT.ends_at}">9:30 PM<`));
  assert.ok(page.includes('<dd>7:30 pm – 9:30 pm IST (2 hours)</dd>'));
  assert.equal(page.split('30 January 2027, 7:30 pm IST</li>').length-1,2); // both copies in Live updates
  assert.deepEqual([...page.slice(page.indexOf('<select id="category"')).matchAll(/<option>([^<]+)<\/option>/g)].map(m=>m[1]),CATEGORIES);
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
  assert.deepEqual(check({category:'',organization:'',designation:'',country:''}),[]); // only name, email and mobile are required
});

test('bad details are refused, and phone numbers never accept letters',()=>{
  assert.deepEqual(check({name:'',email:'x',phone:'',category:'Other'}).sort(),['category','email','name','phone']);
  for(const phone of ['98765abcde','9876543210x','1234567890','+919876543210'])assert.deepEqual(check({phone}),['phone'],phone);
  assert.deepEqual(check({dial:'IN'}),['phone']);
  for(const email of ['a@b','a b@c.com','a@b.com,c@d.com','<a@b.com>'])assert.deepEqual(check({email}),['email'],email);
  assert.deepEqual(check({organization:'x'.repeat(121)}),['organization']);
  assert.deepEqual(Object.keys(validateRegistration(normaliseRegistration(null))).sort(),['email','name','phone']);
});

test('registration ends with the event, and only a full https link is accepted',()=>{
  assert.equal(eventOver(Date.parse(EVENT.ends_at)-1),false);assert.equal(eventOver(Date.parse(EVENT.ends_at)),true);
  assert.deepEqual(joinUrlFrom(' https://zoom.us/j/1?pwd=a '),{url:'https://zoom.us/j/1?pwd=a'});
  assert.deepEqual(joinUrlFrom(''),{url:null});
  for(const v of ['zoom.us/j/1','http://zoom.us/j/1','javascript:alert(1)'])assert.ok('error' in joinUrlFrom(v),v);
});

test('only a genuine pass from registering is accepted',()=>{
  process.env.ADMIN_SESSION_SECRET='test-secret-test-secret-test-secret';
  const ask=(cookie:string)=>passFrom(new Request('https://x.test/api/event/join',{headers:{cookie}}));
  const set=passCookie('abc-123');
  assert.match(set,/HttpOnly; Secure; SameSite=Lax/);
  assert.equal(ask(set.split(';')[0]),'abc-123');
  assert.equal(ask(set.split(';')[0].replace('abc-123','abc-124')),null);
  for(const c of ['','abt_event=abc-123','abt_event=abc-123.wrong',`abt_event=${sessionToken('a@b.com')}`])assert.equal(ask(c),null,c);
  assert.ok(!page.includes('zoom.us'));
});

test('the agenda on offer is a real PDF',()=>{
  const file=new URL('../public/event/agenda.pdf',import.meta.url);
  if(existsSync(file))assert.equal(readFileSync(file).subarray(0,5).toString(),'%PDF-');
  assert.ok(page.includes('href="/event/agenda.pdf"'));
});

test('a startup needs a name, domain and description, and only a YouTube video',()=>{
  const ok={name:'Acme',domain:'Health',description:'We help.',video:'https://youtu.be/dQw4w9WgXcQ'};
  assert.ok('item' in startupFrom(ok));assert.ok('item' in startupFrom({...ok,video:''}));
  for(const bad of [{name:''},{domain:''},{description:''},{video:'https://evil.test/a.mp4'}])assert.ok('error' in startupFrom({...ok,...bad}),JSON.stringify(bad));
  assert.ok(page.includes('?end=300'));
});

test('a guest needs a name and a real picture',()=>{
  const ok={name:'Asha',photo:'/event/guests/sovit-garg.webp',linkedin:'https://www.linkedin.com/in/a/'};
  assert.ok('item' in guestFrom(ok));assert.ok('item' in guestFrom({...ok,photo:'data:image/webp;base64,AAAA'}));
  for(const bad of [{name:''},{photo:'javascript:alert(1)'},{photo:'data:text/html;base64,AAAA'},{linkedin:'javascript:alert(1)'}])assert.ok('error' in guestFrom({...ok,...bad}),JSON.stringify(bad));
});

test('every guest country has a place on the globe and in the admin list',async()=>{
  const {COUNTRIES}=await import('../src/event-content-rules.js');
  const {PLACES}=await import('../public/event/globe-dash.js');
  assert.deepEqual(Object.keys(PLACES),COUNTRIES);
  const admin=readFileSync(new URL('../public/admin/index.html',import.meta.url),'utf8');
  for(const c of COUNTRIES)assert.ok(admin.includes('<option>'+c+'</option>'),c);
  const used=[...page.matchAll(/<li data-country="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(used.length,12);for(const c of used)assert.ok(COUNTRIES.includes(c),c);
});

test('a password is stored only as a salted hash and must match',async()=>{
  const {hashPassword,passwordMatches}=await import('../server/event-password.js');
  const {passwordError}=await import('../src/event-rules.js');
  const saved=hashPassword('correct horse');
  assert.ok(!saved.includes('correct'));assert.notEqual(saved,hashPassword('correct horse'));
  assert.ok(passwordMatches('correct horse',saved));
  for(const [p,h] of [['wrong horse',saved],['correct horse',null],['',saved]])assert.ok(!passwordMatches(p as string,h as string));
  assert.ok(passwordError('short'));assert.equal(passwordError('long enough'),'');
});

test('every admin can edit the event page, and nobody signed out can',async()=>{
  const {GET}=await import('../api/admin/content.ts');
  const r=await GET(new Request('https://x.test/api/admin/content'));assert.equal(r.status,401);
  const admin=readFileSync(new URL('../public/admin/index.html',import.meta.url),'utf8');
  assert.ok(admin.includes('<button role="tab" data-tab="p" type="button">Event page</button>'));
});

test('the event page uses the website type sizes',()=>{
  const sizes=(css:string)=>{const found:Record<string,string[]>={};for(const [,name,value] of css.matchAll(/(--font-[a-z0-9-]+):\s*(\d+px)/g))(found[name]??=[]).push(value);return found};
  const read=(path:string)=>sizes(readFileSync(new URL(path,import.meta.url),'utf8'));
  const site=read('../src/typography.css'),page=read('../public/event/index.html');
  assert.ok(Object.keys(page).length>8);
  for(const name of Object.keys(page))assert.deepEqual(page[name],site[name],name);
});

test('the hero keeps its event hooks and shows the globe',()=>{
  const hero=page.slice(page.indexOf('<section class="hero">'),page.indexOf('<section class="count"'));
  for(const hook of ['href="#register"','id="zone"','id="date"','id="from"','id="to"','id="abbr"','href="#agenda"','id="globe"'])assert.ok(hero.includes(hook),hook);
  assert.ok(page.includes("import('/event/globe-dash.js')"));
  assert.match(page,/id="agenda"/);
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
