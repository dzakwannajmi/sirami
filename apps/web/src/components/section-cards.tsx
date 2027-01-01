"use client"

import { useTranslations } from "next-intl"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { MiniAreaChart } from "@/components/mini-area-chart"
import { useDeviceStatus } from "@/hooks/useDeviceStatus"
import { useRelativeSeconds } from "@/hooks/useRelativeSeconds"
import { useSensorData } from "@/hooks/useSensorData"
import { useSensorHistory } from "@/hooks/useSensorHistory"
import { useTogglePump } from "@/hooks/useTogglePump"
import { sampleSensorSeries } from "@/lib/chart-sample-data"
import type { SensorReading } from "@/types/sensor"

// Fallback while device_status is still loading. Once loaded, the
// real value (device_status.dry_threshold) drives both this badge and
// the auto pump decision in apps/api -- a single source of truth,
// configurable from PumpSettingsCard, not two hardcoded constants
// that could drift apart. Needs Najmi to confirm once the ESP32 soil
// sensor's real range is known.
const DEFAULT_DRY_THRESHOLD = 30

// device_status.is_online is only ever set to true, so a board counts as
// offline once its heartbeat is older than this.
const OFFLINE_AFTER_SECONDS = 30

// Sparkline history window. Reuses the same 24h query/cache entry
// ChartAreaInteractive's default range already populates, so this
// doesn't add a second query for data that's likely already loaded.
const SPARKLINE_HOURS = 24

// Below this many real points, the sparkline shape barely reads as a
// trend -- fall back to sample data instead of hiding the chart, per
// Najmi's request, but always with a visible "data contoh" label so
// it's never mistaken for a live reading.
const MIN_REAL_POINTS = 2

export function SectionCards() {
  const t = useTranslations("dashboard")
  const sensorQuery = useSensorData()
  const deviceQuery = useDeviceStatus()
  const togglePump = useTogglePump()
  const historyQuery = useSensorHistory(SPARKLINE_HOURS)

  const sensorData = sensorQuery.data
  const dryThreshold = deviceQuery.data?.dry_threshold ?? DEFAULT_DRY_THRESHOLD
  const isSoilFault = sensorData != null && sensorData.soil_moisture === null
  const isSoilDry =
    sensorData?.soil_moisture != null && sensorData.soil_moisture < dryThreshold
  const isPumpOn = deviceQuery.data?.pump_on ?? false
  const secondsSinceLastSeen = useRelativeSeconds(deviceQuery.data?.last_seen_at)
  const isOnline = secondsSinceLastSeen !== null && secondsSinceLastSeen <= OFFLINE_AFTER_SECONDS
  const history = historyQuery.data ?? []

  function formatLastSeen(seconds: number): string {
    if (seconds < 5) return t("deviceStatus.justNow")
    if (seconds < 60) return `${seconds} ${t("deviceStatus.secondsAgo")}`
    if (seconds < 3600) return `${Math.floor(seconds / 60)} ${t("deviceStatus.minutesAgo")}`
    return `${Math.floor(seconds / 3600)} ${t("deviceStatus.hoursAgo")}`
  }

  const cards = [
    {
      key: "temperature",
      field: "temperature",
      label: t("sensorCards.temperature.label"),
      value: sensorData?.temperature,
      unit: "°C",
    },
    {
      key: "soilMoisture",
      field: "soil_moisture",
      label: t("sensorCards.soilMoisture.label"),
      value: sensorData?.soil_moisture,
      unit: "%",
    },
    {
      key: "airHumidity",
      field: "air_humidity",
      label: t("sensorCards.airHumidity.label"),
      value: sensorData?.air_humidity,
      unit: "%",
    },
  ] as const satisfies readonly {
    key: string
    field: keyof Omit<SensorReading, "id" | "recorded_at" | "light_level">
    label: string
    value: number | null | undefined
    unit: string
  }[]

  function formatValue(value: number | null | undefined, unit: string) {
    if (sensorQuery.isLoading) return t("loading")
    if (sensorQuery.error || value === undefined) return t("error")
    if (value === null) return "--"
    return `${value}${unit}`
  }

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant={isSoilDry || isSoilFault ? "destructive" : "outline"}>
          {sensorQuery.isLoading
            ? t("loading")
            : isSoilFault
              ? t("status.soilError")
              : isSoilDry
              ? t("status.dry")
              : t("status.good")}
        </Badge>
        <Badge variant={isOnline ? "outline" : "destructive"}>
          {deviceQuery.isLoading
            ? t("loading")
            : isOnline
              ? t("deviceStatus.online")
              : t("deviceStatus.offline")}
        </Badge>
        {secondsSinceLastSeen !== null && (
          <span className="text-xs text-muted-foreground">
            {t("deviceStatus.lastSeen")}: {formatLastSeen(secondsSinceLastSeen)}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card">
        {cards.map((card) => {
          const realData = history.flatMap((reading) => {
            const value = reading[card.field]
            return value === null ? [] : [{ recorded_at: reading.recorded_at, value }]
          })
          const isSample = realData.length < MIN_REAL_POINTS
          const sparklineData = isSample
            ? sampleSensorSeries(card.field, SPARKLINE_HOURS)
            : realData

          return (
            <Card key={card.key} className="@container/card">
              <CardHeader>
                <CardDescription>{card.label}</CardDescription>
                <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
                  {formatValue(card.value, card.unit)}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-1">
                <MiniAreaChart data={sparklineData} unit={card.unit} />
                {isSample && (
                  <span className="text-[10px] text-muted-foreground">
                    {t("sampleDataNote")}
                  </span>
                )}
              </CardContent>
            </Card>
          )
        })}

        <Card className="@container/card">
          <CardHeader>
            <CardDescription>{t("pumpControl.label")}</CardDescription>
            <CardTitle className="text-2xl font-semibold @[250px]/card:text-3xl">
              {deviceQuery.isLoading
                ? t("loading")
                : isPumpOn
                  ? t("pumpControl.on")
                  : t("pumpControl.off")}
            </CardTitle>
          </CardHeader>
          <CardFooter>
            <Button
              variant={isPumpOn ? "outline" : "default"}
              disabled={togglePump.isPending || deviceQuery.isLoading}
              onClick={() => togglePump.mutate(!isPumpOn)}
            >
              {isPumpOn ? t("pumpControl.turnOff") : t("pumpControl.turnOn")}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
