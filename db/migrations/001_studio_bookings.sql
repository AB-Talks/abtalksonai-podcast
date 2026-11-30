-- ABTalksOnAI Studio bookings. One row per reservation; Razorpay holds the money,
-- this table holds who booked which room and when.
create extension if not exists btree_gist;

create table if not exists studio_bookings (
  id                  uuid primary key default gen_random_uuid(),
  package             text not null check (package in ('record', 'full', 'office')),
  resource            text not null check (resource in ('set-1', 'set-2', 'office')),
  starts_at           timestamptz not null,
  ends_at             timestamptz not null check (ends_at > starts_at),
  name                text not null,
  email               text not null,
  phone               text not null,
  amount_inr          integer not null check (amount_inr > 0),
  razorpay_order_id   text unique,
  razorpay_payment_id text unique,
  -- created: slot held while the customer pays (15 minutes)
  -- expired: hold ran out unpaid
  -- conflict: paid after the hold ran out and someone else took the slot (refund by hand)
  status              text not null default 'created'
                        check (status in ('created', 'paid', 'failed', 'expired', 'conflict', 'cancelled', 'refunded')),
  is_test             boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  -- No two live reservations may overlap in the same room.
  constraint studio_bookings_no_overlap exclude using gist (
    resource with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status in ('created', 'paid'))
);

create index if not exists studio_bookings_resource_time on studio_bookings (resource, starts_at);
create index if not exists studio_bookings_status on studio_bookings (status, created_at);
