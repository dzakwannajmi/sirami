-- Sirami: LED lab page (class assignment). Singleton row holding what the
-- dashboard wants the two LEDs on the ESP8266 to do.
--
-- `effect = 'none'` means manual: the device follows led1_on / led2_on.
-- Any other effect makes the device run that light pattern on both LEDs
-- and ignore the two switches until the effect is set back to 'none'.
--
-- Same RLS shape as device_status: public select, writes only through
-- apps/api with the service role key.

create table if not exists led_control (
  id smallint primary key default 1 check (id = 1),
  led1_on boolean not null default false,
  led2_on boolean not null default false,
  effect text not null default 'none'
    check (effect in (
      'none',
      'alternate_blink',
      'sync_blink',
      'breathing_fade',
      'swing_fade',
      'sos',
      'candle'
    )),
  updated_at timestamptz not null default now()
);

insert into led_control (id)
values (1)
on conflict (id) do nothing;

alter table led_control enable row level security;

create policy "Allow public read access to led_control"
  on led_control for select
  to anon, authenticated
  using (true);

-- Let apps/web subscribe to led_control updates through Supabase
-- Realtime. NOT safe to blindly re-run: errors if the table is already in
-- the publication (same caveat as 0001 and 0002).
alter publication supabase_realtime add table led_control;
