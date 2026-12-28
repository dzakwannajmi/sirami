-- Sirami: the Smart Garden board has no light sensor, so light_level stays
-- empty instead of holding a made-up value.

alter table sensor_data
  alter column light_level drop not null;
