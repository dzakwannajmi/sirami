-- Sirami: initial schema for sensor_data and device_status.
-- Single-device model (no device_id column): this project has exactly
-- one ESP32, matching the "no multi-tenant" non-goal in CLAUDE.md.
--
-- Write access: only apps/api writes to these tables, using the
-- Supabase service role key (bypasses RLS). apps/web reads them
-- directly with the anon key for Supabase Realtime, so the only RLS
-- policy needed here is public SELECT.

create table if not exists sensor_data (
  id bigint generated always as identity primary key,
  soil_moisture numeric not null,
  temperature numeric not null,
  air_humidity numeric not null,
  light_level numeric not null,
  recorded_at timestamptz not null default now()
);

create index if not exists sensor_data_recorded_at_idx
  on sensor_data (recorded_at desc);

-- Singleton table: exactly one row (id always 1) describing the one
-- ESP32 device this project controls.
create table if not exists device_status (
  id smallint primary key default 1 check (id = 1),
  is_online boolean not null default false,
  pump_on boolean not null default false,
  last_seen_at timestamptz,
  updated_at timestamptz not null default now()
);

insert into device_status (id, is_online, pump_on)
values (1, false, false)
on conflict (id) do nothing;

alter table sensor_data enable row level security;
alter table device_status enable row level security;

create policy "Allow public read access to sensor_data"
  on sensor_data for select
  to anon, authenticated
  using (true);

create policy "Allow public read access to device_status"
  on device_status for select
  to anon, authenticated
  using (true);

-- No insert/update/delete policy for anon or authenticated: writes only
-- happen from apps/api through the service role key, which bypasses
-- RLS entirely.

-- Let apps/web subscribe to changes through Supabase Realtime. Safe to
-- re-run: errors if the table is already in the publication.
alter publication supabase_realtime add table sensor_data;
alter publication supabase_realtime add table device_status;
