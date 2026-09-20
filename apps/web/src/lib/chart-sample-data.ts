// Deterministic placeholder series used ONLY when real history is too
// sparse to show a meaningful chart shape yet (a freshly seeded
// Supabase table, or a pump that has never been toggled manually).
// Callers always prefer real data and fall back to this purely for a
// demo-friendly preview -- every place that uses it also shows a
// visible "data contoh" label, so nobody mistakes this for a live
// reading. The wave is a fixed sine curve (not random) so the shape
// stays stable between renders and screenshots.
export interface SamplePoint {
  recorded_at: string
  value: number
}

interface SensorSampleProfile {
  baseline: number
  amplitude: number
}

// One profile per sensor field, tuned to a plausible-looking range
// for that metric -- not calibrated to any real Sirami hardware, just
// enough to look like a believable reading while the label makes
// clear it is not one.
export const SENSOR_SAMPLE_PROFILES: Record<
  "temperature" | "soil_moisture" | "air_humidity" | "light_level",
  SensorSampleProfile
> = {
  temperature: { baseline: 28, amplitude: 2.5 },
  soil_moisture: { baseline: 45, amplitude: 15 },
  air_humidity: { baseline: 65, amplitude: 10 },
  light_level: { baseline: 320, amplitude: 180 },
}

export function sampleSensorSeries(
  field: keyof typeof SENSOR_SAMPLE_PROFILES,
  hours: number,
  points = 12
): SamplePoint[] {
  const { baseline, amplitude } = SENSOR_SAMPLE_PROFILES[field]
  const now = Date.now()
  const stepMs = (hours * 60 * 60 * 1000) / Math.max(points - 1, 1)

  return Array.from({ length: points }, (_, i) => {
    const t = i / Math.max(points - 1, 1)
    const value = baseline + amplitude * Math.sin(t * Math.PI * 1.5)
    return {
      recorded_at: new Date(now - (points - 1 - i) * stepMs).toISOString(),
      value: Math.round(value * 10) / 10,
    }
  })
}

// Illustrative manual-vs-auto split for DeviceAnalyticsCard when
// pump_activity has no rows yet (skewed toward auto since the
// dry_threshold logic is expected to trigger more often than someone
// manually clicking the button).
export const SAMPLE_PUMP_ACTIVITY_SPLIT = { manual: 6, auto: 9 } as const
