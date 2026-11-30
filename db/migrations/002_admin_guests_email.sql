-- Admin notes and email tracking on bookings, guest suggestions, and admin login codes.

alter table studio_bookings add column if not exists admin_note text;
alter table studio_bookings add column if not exists confirmation_sent_at timestamptz;
alter table studio_bookings add column if not exists team_alert_sent_at timestamptz;
alter table studio_bookings add column if not exists reminder_sent_at timestamptz;

-- Guest suggestions from the podcast site's "Who should we talk to?" form.
create table if not exists guest_suggestions (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null,
  email               text not null,
  guest               text not null,
  reason              text not null,
  status              text not null default 'new' check (status in ('new', 'contacted', 'booked', 'declined')),
  admin_note          text,
  thanks_sent_at      timestamptz,
  team_alert_sent_at  timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists guest_suggestions_created on guest_suggestions (created_at desc);

-- One-time codes for /admin sign-in. Only a hash of the code is stored.
create table if not exists admin_login_codes (
  id          uuid primary key default gen_random_uuid(),
  email       text not null,
  code_hash   text not null,
  expires_at  timestamptz not null,
  attempts    integer not null default 0,
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists admin_login_codes_email on admin_login_codes (email, created_at desc);
