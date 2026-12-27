-- Sirami: egg incubator page. Singleton row holding both what the dashboard
-- wants the board to do and what the board last reported.
--
-- `manual = false` means the board decides from its sensor and ignores
-- heater_on, mist_on and fan_on.
--
-- Same RLS shape as led_control: public select, writes only through apps/api
-- with the service role key.

create table if not exists incubator (
  id smallint primary key default 1 check (id = 1),
  manual boolean not null default false,
  heater_on boolean not null default false,
  mist_on boolean not null default false,
  fan_on boolean not null default false,
  servo_on boolean not null default false,
  hatching boolean not null default false,
  temperature numeric,
  humidity numeric,
  heater_state boolean not null default false,
  mist_state boolean not null default false,
  fan_state boolean not null default false,
  last_seen_at timestamptz,
  updated_at timestamptz not null default now()
);

insert into incubator (id)
values (1)
on conflict (id) do nothing;

alter table incubator enable row level security;

create policy "Allow public read access to incubator"
  on incubator for select
  to anon, authenticated
  using (true);

-- NOT safe to blindly re-run: errors if the table is already in the
-- publication (same caveat as the earlier migrations).
alter publication supabase_realtime add table incubator;
