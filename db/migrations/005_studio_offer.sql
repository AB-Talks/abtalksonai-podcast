-- The offer shown on the Studio page, edited in /admin. A single row.
create table if not exists studio_offer (
  id          integer primary key default 1 check (id = 1),
  text        text not null,
  enabled     boolean not null default false,
  updated_by  text,
  updated_at  timestamptz not null default now()
);
insert into studio_offer (id, text, enabled)
values (1, 'Your first podcast recording is completely free for 1 hour.', true)
on conflict (id) do nothing;
