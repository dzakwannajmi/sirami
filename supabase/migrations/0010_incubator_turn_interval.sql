-- Sirami: choose how often the tray turns. false: every 10 seconds (to show it
-- working), true: every 6 hours (real incubation).

alter table incubator
  add column if not exists turn_6h boolean not null default false;
