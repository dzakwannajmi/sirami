"use client"

import { useTranslations } from "next-intl"

import { LedEffectsCard } from "@/components/led-effects-card"
import { LedSwitchesCard } from "@/components/led-switches-card"
import { Badge } from "@/components/ui/badge"
import { useLedControl } from "@/hooks/useLedControl"
import { useLedDeviceOnline } from "@/hooks/useLedDeviceOnline"

export default function LedsPage() {
  const t = useTranslations("leds")
  const tDevice = useTranslations("dashboard.deviceStatus")
  const ledQuery = useLedControl()
  const isOnline = useLedDeviceOnline(ledQuery.data?.last_seen_at)

  return (
    <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
      <div className="flex flex-col gap-2 px-4 lg:px-6">
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="text-muted-foreground text-sm">{t("description")}</p>
        <div>
          <Badge variant={isOnline ? "outline" : "destructive"}>
            {isOnline ? tDevice("online") : tDevice("offline")}
          </Badge>
        </div>
        {!ledQuery.isLoading && !isOnline && (
          <p className="text-muted-foreground text-sm">{t("offlineNotice")}</p>
        )}
      </div>
      <div className="grid grid-cols-1 gap-4 px-4 @3xl/main:grid-cols-2 lg:px-6">
        <LedSwitchesCard />
        <LedEffectsCard />
      </div>
    </div>
  )
}
