"use client"

import { useTranslations } from "next-intl"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { useDeviceStatus } from "@/hooks/useDeviceStatus"
import { useRelativeSeconds } from "@/hooks/useRelativeSeconds"
import { useSensorData } from "@/hooks/useSensorData"
import { useTogglePump } from "@/hooks/useTogglePump"

// Fallback while device_status is still loading. Once loaded, the
// real value (device_status.dry_threshold) drives both this badge and
// the auto pump decision in apps/api -- a single source of truth,
// configurable from PumpSettingsCard, not two hardcoded constants
// that could drift apart. Needs Najmi to confirm once the ESP32 soil
// sensor's real range is known.
const DEFAULT_DRY_THRESHOLD = 30

export function SectionCards() {
  const t = useTranslations("dashboard")
  const sensorQuery = useSensorData()
  const deviceQuery = useDeviceStatus()
  const togglePump = useTogglePump()

  const sensorData = sensorQuery.data
  const dryThreshold = deviceQuery.data?.dry_threshold ?? DEFAULT_DRY_THRESHOLD
  const isSoilDry = sensorData != null && sensorData.soil_moisture < dryThreshold
  const isOnline = deviceQuery.data?.is_online ?? false
  const isPumpOn = deviceQuery.data?.pump_on ?? false
  const secondsSinceLastSeen = useRelativeSeconds(deviceQuery.data?.last_seen_at)

  function formatLastSeen(seconds: number): string {
    if (seconds < 5) return t("deviceStatus.justNow")
    if (seconds < 60) return `${seconds} ${t("deviceStatus.secondsAgo")}`
    if (seconds < 3600) return `${Math.floor(seconds / 60)} ${t("deviceStatus.minutesAgo")}`
    return `${Math.floor(seconds / 3600)} ${t("deviceStatus.hoursAgo")}`
  }

  const cards = [
    {
      key: "temperature",
      label: t("sensorCards.temperature.label"),
      value: sensorData?.temperature,
      unit: "°C",
    },
    {
      key: "soilMoisture",
      label: t("sensorCards.soilMoisture.label"),
      value: sensorData?.soil_moisture,
      unit: "%",
    },
    {
      key: "airHumidity",
      label: t("sensorCards.airHumidity.label"),
      value: sensorData?.air_humidity,
      unit: "%",
    },
    {
      key: "light",
      label: t("sensorCards.light.label"),
      value: sensorData?.light_level,
      unit: " lux",
    },
  ] as const

  function formatValue(value: number | undefined, unit: string) {
    if (sensorQuery.isLoading) return t("loading")
    if (sensorQuery.error || value === undefined) return t("error")
    return `${value}${unit}`
  }

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant={isSoilDry ? "destructive" : "outline"}>
          {sensorQuery.isLoading
            ? t("loading")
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
        {cards.map((card) => (
          <Card key={card.key} className="@container/card">
            <CardHeader>
              <CardDescription>{card.label}</CardDescription>
              <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
                {formatValue(card.value, card.unit)}
              </CardTitle>
            </CardHeader>
          </Card>
        ))}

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
