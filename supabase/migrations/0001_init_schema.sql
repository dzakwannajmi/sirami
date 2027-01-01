-- Sirami Smart Garden database. Run once on a new Supabase project, in the
-- SQL Editor or with `supabase db push`.

-- Readings sent by the board through POST /sensor.
create table if not exists sensor_data (
  id bigint generated always as identity primary key,
  soil_moisture numeric, -- null when the soil probe reads a fault
  temperature numeric not null,
  air_humidity numeric not null,
  light_level numeric, -- optional, for boards with a light sensor
  recorded_at timestamptz not null default now()
);

create index if not exists sensor_data_recorded_at_idx
  on sensor_data (recorded_at desc);

-- Single row holding the pump command and the board's last contact.
create table if not exists device_status (
  id smallint primary key default 1 check (id = 1),
  is_online boolean not null default false,
  pump_on boolean not null default false,
  mode text not null default 'manual' check (mode in ('auto', 'manual')),
  dry_threshold numeric not null default 30,
  last_seen_at timestamptz,
  updated_at timestamptz not null default now()
);

insert into device_status (id) values (1) on conflict (id) do nothing;

-- Every pump change, shown as the activity log.
create table if not exists pump_activity (
  id bigint generated always as identity primary key,
  pump_on boolean not null,
  source text not null check (source in ('manual', 'auto')),
  changed_at timestamptz not null default now()
);

create index if not exists pump_activity_changed_at_idx
  on pump_activity (changed_at desc);

-- The dashboard can only read. All writes go through apps/api, which uses the
-- service role key.
alter table sensor_data enable row level security;
alter table device_status enable row level security;
alter table pump_activity enable row level security;

create policy "Allow public read access to sensor_data"
  on sensor_data for select to anon, authenticated using (true);
create policy "Allow public read access to device_status"
  on device_status for select to anon, authenticated using (true);
create policy "Allow public read access to pump_activity"
  on pump_activity for select to anon, authenticated using (true);

-- Live updates on the dashboard.
alter publication supabase_realtime add table sensor_data, device_status, pump_activity;
