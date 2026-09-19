-- Sirami: Auto/Manual pump mode, adjustable dry-soil threshold, and a
-- pump activity log (see CLAUDE.md 6.3 Nice-to-Have).
--
-- device_status grows two columns: `mode` decides whether apps/api's
-- POST /sensor handler is allowed to flip the pump on its own, and
-- `dry_threshold` is the soil_moisture percentage it (and the
-- dashboard's "tanah kering" badge) compares readings against. This
-- replaces the previously hardcoded threshold constant in
-- apps/web/src/components/section-cards.tsx with a single value both
-- the auto-decision logic and the UI badge read from the database.

alter table device_status
  add column if not exists mode text not null default 'manual'
    check (mode in ('auto', 'manual')),
  add column if not exists dry_threshold numeric not null default 30;

-- One row per pump state change, whoever caused it: a manual click on
-- the dashboard (source = 'manual') or the auto-decision logic inside
-- POST /sensor (source = 'auto'). Read-only from apps/web, same RLS
-- shape as sensor_data/device_status: public select, writes only
-- through apps/api's service role key.
create table if not exists pump_activity (
  id bigint generated always as identity primary key,
  pump_on boolean not null,
  source text not null check (source in ('manual', 'auto')),
  changed_at timestamptz not null default now()
);

create index if not exists pump_activity_changed_at_idx
  on pump_activity (changed_at desc);

alter table pump_activity enable row level security;

create policy "Allow public read access to pump_activity"
  on pump_activity for select
  to anon, authenticated
  using (true);

-- Let apps/web subscribe to pump_activity inserts through Supabase
-- Realtime. NOT safe to blindly re-run: unlike the "if not exists"
-- statements above, this errors if the table is already in the
-- publication (matches the same caveat in 0001_init_schema.sql).
alter publication supabase_realtime add table pump_activity;
