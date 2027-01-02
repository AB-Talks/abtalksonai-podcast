-- Likes on the Startups Fair cards (/event): one per browser per startup.
create table if not exists event_startup_likes (
  event       text not null,
  startup     text not null,
  visitor     text not null,
  created_at  timestamptz not null default now(),
  primary key (event, startup, visitor)
);
