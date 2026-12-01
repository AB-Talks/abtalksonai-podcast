-- The site's two newer forms, saved for the admin: campus workshop enquiries and Join Us requests.

create table if not exists campus_enquiries (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null,
  institute           text not null,
  dial                text not null,
  phone               text not null,
  preferred_date      date not null,
  mode                text not null check (mode in ('Virtual', 'Offline')),
  status              text not null default 'new' check (status in ('new', 'contacted', 'scheduled', 'done', 'declined')),
  admin_note          text,
  team_alert_sent_at  timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists campus_enquiries_created on campus_enquiries (created_at desc);

-- "Join Us": people who want to come on the podcast or collaborate.
create table if not exists join_requests (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null,
  linkedin            text not null,
  dates               date[] not null,
  dial                text not null,
  phone               text not null,
  location            text not null,
  mode                text not null check (mode in ('Virtual', 'In-Person')),
  status              text not null default 'new' check (status in ('new', 'contacted', 'booked', 'declined')),
  admin_note          text,
  team_alert_sent_at  timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists join_requests_created on join_requests (created_at desc);
