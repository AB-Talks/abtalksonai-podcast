-- Guests and Startups Fair cards on /event, edited by a super admin in /admin.
create table if not exists event_guests (
  id          text primary key default gen_random_uuid()::text,
  event       text not null,
  name        text not null,
  role        text not null default '',
  company     text not null default '',
  linkedin    text not null default '',
  country     text not null default '',
  photo       text not null, -- a file under /event/, or an uploaded picture as a data: URL
  position    int not null default 100,
  updated_by  text,
  updated_at  timestamptz not null default now()
);
create table if not exists event_startups (
  id           text primary key default gen_random_uuid()::text,
  event        text not null,
  name         text not null,
  domain       text not null,
  description  text not null,
  video        text not null default '',
  position     int not null default 100,
  updated_by   text,
  updated_at   timestamptz not null default now()
);
-- The guests already on the page, so they can be edited.
insert into event_guests (id, event, name, role, company, linkedin, photo, position, country) values
  ('stacey-novak','ai-leaders-roundtable-2027','Stacey Novak','Senior Operation Leader','Microsoft','https://www.linkedin.com/in/staceynovak/','/event/guests/stacey-novak.webp',10,'USA'),
  ('vik-ghai','ai-leaders-roundtable-2027','Vik Ghai','Co-Founder & Managing Partner','G2C Ventures','https://www.linkedin.com/in/vikghai/','/event/guests/vik-ghai.webp',20,'USA'),
  ('pavi-gupta','ai-leaders-roundtable-2027','Pavi Gupta','Founder','The Insights Exchange','https://www.linkedin.com/in/pavigupta/','/event/guests/pavi-gupta.webp',30,'USA'),
  ('yahya-cheema','ai-leaders-roundtable-2027','Yahya Cheema','Founder & Managing Partner','Avirso','https://www.linkedin.com/in/ycheema/','/event/guests/yahya-cheema.webp',40,'USA'),
  ('sanjay-mehta','ai-leaders-roundtable-2027','Sanjay Mehta','Founder & Partner','100X.VC','https://www.linkedin.com/in/mehta-sanjay/','/event/guests/sanjay-mehta.webp',50,'India'),
  ('ananthanarayanan-s','ai-leaders-roundtable-2027','Ananthanarayanan S','Managing Director','Articul8 AI','https://www.linkedin.com/in/ananth/','/event/guests/ananthanarayanan-s.webp',60,'India'),
  ('sovit-garg','ai-leaders-roundtable-2027','Sovit Garg','Co-Founder & CTO','CLARC AI','https://www.linkedin.com/in/sovitgarg/','/event/guests/sovit-garg.webp',70,'India'),
  ('dr-manish-gupta','ai-leaders-roundtable-2027','Dr. Manish Gupta','Founder & CEO','BizNeuro AI','https://www.linkedin.com/in/manish-gupta-phd-aiexpert/','/event/guests/dr-manish-gupta.webp',80,'India'),
  ('abhishek-farkade','ai-leaders-roundtable-2027','Abhishek Farkade','SVP','Jio','https://www.linkedin.com/in/abhishekfarkade/','/event/guests/abhishek-farkade.webp',85,'India'),
  ('veena-v','ai-leaders-roundtable-2027','Veena V','Head - Client Success, Delivery & Growth','Fractal Analytics (Analytics Vidhya)','https://www.linkedin.com/in/veenavis/','/event/guests/veena-v.webp',87,'India'),
  ('rewin-koul','ai-leaders-roundtable-2027','Rewin Koul','Head of Product & AI','Stealth AI','https://www.linkedin.com/in/rewin-koul-5368a959/','/event/guests/rewin-koul.webp',90,'Dubai'),
  ('marvin-martinez','ai-leaders-roundtable-2027','Marvin Martinez','Co-Founder','Bandsaw AI','https://www.linkedin.com/in/marvin-bandsawai/','/event/guests/marvin-martinez.webp',100,''),
  ('vladimir-greavu','ai-leaders-roundtable-2027','Vladimir Greavu','Founder','Tweak.ist','https://www.linkedin.com/in/vladimir-greavu-351737a/','/event/guests/vladimir-greavu.webp',110,''),
  ('beny-rubinstein','ai-leaders-roundtable-2027','Beny Rubinstein','Founder & CEO','BZR Insights','https://www.linkedin.com/in/rubinsteinbeny/','/event/guests/beny-rubinstein.webp',120,'Israel')
on conflict (id) do nothing;
