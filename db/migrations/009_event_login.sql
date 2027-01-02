-- A password for each registration, so the person can log in on /event and join. Only a salted hash is kept.
alter table event_registrations add column if not exists password_hash text;
alter table event_registrations add column if not exists login_failures int not null default 0;
alter table event_registrations add column if not exists locked_until timestamptz;
