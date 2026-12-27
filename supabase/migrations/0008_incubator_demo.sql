-- Sirami: demo mode for the incubator. Real humidity moves too slowly for a
-- live presentation, so while demo is on the board decides from these two
-- values instead of its sensor.

alter table incubator
  add column if not exists demo boolean not null default false,
  add column if not exists demo_temperature numeric not null default 30
    check (demo_temperature between 20 and 45),
  add column if not exists demo_humidity numeric not null default 65
    check (demo_humidity between 20 and 95);
