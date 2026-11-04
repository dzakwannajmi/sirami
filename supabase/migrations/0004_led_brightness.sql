-- Sirami: per-LED brightness for the LED lab page (slider from dim to full).
--
-- Brightness is a percentage (0-100) applied while a LED is on and no
-- light effect is running. Existing rows keep working: both LEDs default
-- to full brightness, which is how they behaved before this column.

alter table led_control
  add column if not exists led1_brightness smallint not null default 100
    check (led1_brightness between 0 and 100),
  add column if not exists led2_brightness smallint not null default 100
    check (led2_brightness between 0 and 100);
