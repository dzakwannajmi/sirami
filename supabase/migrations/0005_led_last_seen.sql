-- Sirami: presence signal for the LED lab page.
--
-- device_status.is_online is only ever set to true (nothing flips it back
-- when the device goes quiet), so the dashboard cannot tell a powered-off
-- board from a connected one. led_control.last_seen_at is refreshed by
-- GET /device/leds while the board is polling. The page treats the device
-- as offline once this timestamp is older than a short threshold, and
-- disables its switches and sliders until the board is back.

alter table led_control
  add column if not exists last_seen_at timestamptz;
