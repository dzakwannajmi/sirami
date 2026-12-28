-- Sirami: one-shot servo test started from the dashboard. The board runs the
-- test each time servo_test_id changes.

alter table incubator
  add column if not exists servo_test text
    check (servo_test in ('90', '180', '240', '360', 'full')),
  add column if not exists servo_test_id bigint not null default 0;
