"use client"

import { useTranslations } from "next-intl"

import { Badge } from "@/components/ui/badge"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useLatestClimate } from "@/hooks/useLatestClimate"
import { useRelativeSeconds } from "@/hooks/useRelativeSeconds"

// The device posts about once a minute (see the climate firmware example).
// Three missed posts in a row means it lost power or WiFi.
const OFFLINE_AFTER_SECONDS = 180

// Current temperature and humidity from the newest saved reading, plus an
// online/offline badge. When the device is off, the last saved values stay on
// screen, they are just marked as old.
export function ClimateCards() {
  const t = useTranslations("climate")
  const tDevice = useTranslations("dashboard.deviceStatus")
  const latestQuery = useLatestClimate()

  const latest = latestQuery.data
  const secondsSinceReading = useRelativeSeconds(latest?.recorded_at)
  const isOnline = secondsSinceReading !== null && secondsSinceReading <= OFFLINE_AFTER_SECONDS

  function formatAge(seconds: number): string {
    if (seconds < 5) return tDevice("justNow")
    if (seconds < 60) return `${seconds} ${tDevice("secondsAgo")}`
    if (seconds < 3600) return `${Math.floor(seconds / 60)} ${tDevice("minutesAgo")}`
    return `${Math.floor(seconds / 3600)} ${tDevice("hoursAgo")}`
  }

  const cards = [
    { key: "temperature", label: t("temperature"), value: latest?.temperature, unit: "°C" },
    { key: "humidity", label: t("humidity"), value: latest?.humidity, unit: "%" },
  ]

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="flex flex-wrap items-center gap-2">
        {!latestQuery.isLoading && (
          <Badge variant={isOnline ? "outline" : "destructive"}>
            {isOnline ? tDevice("online") : tDevice("offline")}
          </Badge>
        )}
        {secondsSinceReading !== null && (
          <span className="text-muted-foreground text-sm">
            {t("lastReading")}: {formatAge(secondsSinceReading)}
          </span>
        )}
      </div>
      {!latestQuery.isLoading && latest && !isOnline && (
        <p className="text-muted-foreground text-sm">{t("offlineNotice")}</p>
      )}
      {!latestQuery.isLoading && !latest && (
        <p className="text-muted-foreground text-sm">{t("noData")}</p>
      )}
      <div className="grid grid-cols-1 gap-4 @xl/main:grid-cols-2">
        {cards.map((card) => (
          <Card key={card.key} className="@container/card">
            <CardHeader>
              <CardDescription>{card.label}</CardDescription>
              <CardTitle className="text-3xl font-semibold tabular-nums">
                {card.value === undefined ? "--" : `${card.value}${card.unit}`}
              </CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  )
}
