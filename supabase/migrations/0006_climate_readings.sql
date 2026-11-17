-- Sirami: temperature and humidity history from the DHT sensor (class
-- assignment, separate from sensor_data).
--
-- sensor_data needs all four plant sensors (soil moisture, temperature,
-- air humidity, light) in every row, but this board only has a DHT sensor.
-- A separate table keeps the two readings honest instead of filling the
-- missing columns with made-up values.
--
-- One row per reading, never overwritten, so the history stays in the
-- database while the device is off. Same RLS shape as sensor_data: public
-- select, writes only through apps/api with the service role key.

create table if not exists climate_readings (
  id bigint generated always as identity primary key,
  temperature numeric not null check (temperature between -40 and 80),
  humidity numeric not null check (humidity between 0 and 100),
  recorded_at timestamptz not null default now()
);

create index if not exists climate_readings_recorded_at_idx
  on climate_readings (recorded_at desc);

alter table climate_readings enable row level security;

create policy "Allow public read access to climate_readings"
  on climate_readings for select
  to anon, authenticated
  using (true);

-- Let apps/web subscribe to new readings through Supabase Realtime. NOT safe
-- to blindly re-run: errors if the table is already in the publication
-- (same caveat as the earlier migrations).
alter publication supabase_realtime add table climate_readings;
