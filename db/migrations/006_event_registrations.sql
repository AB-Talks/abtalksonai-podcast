-- Registrations for ABTalks' own events (/event), and each event's Zoom link and open/closed switch.
create table if not exists event_registrations (
  id                    uuid primary key default gen_random_uuid(),
  event                 text not null,
  name                  text not null,
  email                 text not null,
  dial                  text not null,
  phone                 text not null,
  category              text not null,
  organization          text,
  designation           text,
  country               text,
  status                text not null default 'registered' check (status in ('registered', 'cancelled')),
  admin_note            text,
  confirmation_sent_at  timestamptz,
  reminder_sent_at      timestamptz,
  join_sent_at          timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
-- One registration per email address for each event.
create unique index if not exists event_registrations_once on event_registrations (event, lower(email));
create index if not exists event_registrations_created on event_registrations (event, created_at desc);

create table if not exists event_settings (
  event       text primary key,
  open        boolean not null default true,
  join_url    text,
  updated_by  text,
  updated_at  timestamptz not null default now()
);
insert into event_settings (event) values ('ai-leaders-roundtable-2027') on conflict (event) do nothing;
