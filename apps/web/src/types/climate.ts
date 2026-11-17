// Mirrors the climate_readings table (see supabase/migrations).
export interface ClimateReading {
  id: number;
  temperature: number;
  humidity: number;
  recorded_at: string;
}
