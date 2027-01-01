// Mirrors the sensor_data table (see supabase/migrations/0001_init_schema.sql).
export interface SensorReading {
  id: number;
  soil_moisture: number | null; // null when the probe reads a fault
  temperature: number;
  air_humidity: number;
  light_level: number | null;
  recorded_at: string;
}

// Payload the ESP32 sends when reporting a new reading.
export interface SensorReadingInput {
  soil_moisture: number | null; // null when the probe reads a fault
  temperature: number;
  air_humidity: number;
  light_level: number | null;
}
