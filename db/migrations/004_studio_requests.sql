-- Studio booking requests: used while online payment is switched off (STUDIO_PAYMENTS is not "on").
-- The customer picks a package and time, the team calls back to confirm. A request does not hold the slot.
create table if not exists studio_requests (
  id                  uuid primary key default gen_random_uuid(),
  package             text not null check (package in ('record', 'full', 'office')),
  resource            text not null check (resource in ('set-1', 'set-2', 'office')),
  starts_at           timestamptz not null,
  ends_at             timestamptz not null,
  name                text not null,
  email               text not null,
  phone               text not null,
  amount_inr          integer not null,
  status              text not null default 'new' check (status in ('new', 'contacted', 'confirmed', 'declined')),
  admin_note          text,
  thanks_sent_at      timestamptz,
  team_alert_sent_at  timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists studio_requests_created on studio_requests (created_at desc);
