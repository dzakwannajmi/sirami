"use client"

import { useDeviceStatus } from "./useDeviceStatus"
import { useRelativeSeconds } from "./useRelativeSeconds"
import { useSensorData } from "./useSensorData"

// How long without a new reading before the device is treated as
// offline. The ESP32 firmware lives outside this repo, so its real
// reporting interval isn't known here -- 10 minutes is a placeholder
// guess, generous enough to not false-positive on a normal send gap.
// Adjust once Najmi confirms how often the device actually reports.
const OFFLINE_THRESHOLD_SECONDS = 10 * 60

// Physically-plausible ranges per sensor, used only to flag a reading
// that looks like a sensor fault (stuck, disconnected, miswired).
// This is a best-effort heuristic, not real error telemetry: the
// ESP32 doesn't report explicit error codes to this backend, so
// "sensor can't read" can only be inferred from an implausible value,
// never confirmed.
const SENSOR_RANGE_CHECKS: {
  metric: "temperature" | "soil_moisture" | "air_humidity" | "light_level"
  min: number
  max: number
}[] = [
  { metric: "temperature", min: -10, max: 60 },
  { metric: "soil_moisture", min: 0, max: 100 },
  { metric: "air_humidity", min: 0, max: 100 },
  { metric: "light_level", min: 0, max: 100000 },
]

export type DeviceAlert =
  | { id: string; kind: "deviceOffline"; severity: "critical"; minutes: number }
  | {
      id: string
      kind: "sensorAnomaly"
      severity: "warning"
      metric: (typeof SENSOR_RANGE_CHECKS)[number]["metric"]
      value: number
    }

// Derives real-time alerts purely from data already flowing through
// useDeviceStatus/useSensorData (both Supabase Realtime-backed), so
// this needs no extra subscription or endpoint of its own -- new
// readings and status updates recompute the alert list automatically.
export function useDeviceAlerts(): DeviceAlert[] {
  const deviceQuery = useDeviceStatus()
  const sensorQuery = useSensorData()
  const secondsSinceLastSeen = useRelativeSeconds(deviceQuery.data?.last_seen_at)

  const alerts: DeviceAlert[] = []

  if (secondsSinceLastSeen !== null && secondsSinceLastSeen > OFFLINE_THRESHOLD_SECONDS) {
    alerts.push({
      id: "device-offline",
      kind: "deviceOffline",
      severity: "critical",
      minutes: Math.floor(secondsSinceLastSeen / 60),
    })
  }

  const reading = sensorQuery.data
  if (reading) {
    for (const check of SENSOR_RANGE_CHECKS) {
      const value = reading[check.metric]
      if (value !== null && (value < check.min || value > check.max)) {
        alerts.push({
          id: `sensor-anomaly-${check.metric}`,
          kind: "sensorAnomaly",
          severity: "warning",
          metric: check.metric,
          value,
        })
      }
    }
  }

  return alerts
}
