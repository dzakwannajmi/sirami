"use client"

import { AlertTriangleIcon, BellIcon, WifiOffIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useDeviceAlerts } from "@/hooks/useDeviceAlerts"

// useDeviceAlerts reports the raw DB column name (matches SensorReading),
// but the sensorCards.* i18n keys are camelCase without the DB suffixes --
// this maps one to the other so the alert can reuse the same labels the
// stat cards already show, instead of duplicating a translated name.
const METRIC_LABEL_KEYS = {
  temperature: "temperature",
  soil_moisture: "soilMoisture",
  air_humidity: "airHumidity",
  light_level: "light",
} as const

// Real-time alert bell. Alerts are derived client-side from data
// already flowing through useDeviceStatus/useSensorData (see
// useDeviceAlerts for the exact heuristics and their honest limits --
// this is a best-effort proxy, not real ESP32 error telemetry), so
// the badge and list update the moment those queries update, with no
// separate polling of their own.
export function NotificationsMenu() {
  const t = useTranslations("dashboard.alerts")
  const td = useTranslations("dashboard")
  const alerts = useDeviceAlerts()
  const hasAlerts = alerts.length > 0

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" aria-label={t("title")} className="relative" />}
      >
        <BellIcon />
        {hasAlerts && (
          <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-destructive" />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel>{t("title")}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {!hasAlerts ? (
          <p className="px-3 py-6 text-center text-xs font-normal tracking-normal text-muted-foreground normal-case">
            {t("empty")}
          </p>
        ) : (
          <div className="flex flex-col gap-1 py-1">
            {alerts.map((alert) => (
              <div key={alert.id} className="flex items-start gap-2.5 px-3 py-2">
                {alert.kind === "deviceOffline" ? (
                  <WifiOffIcon className="mt-0.5 size-3.5 shrink-0 text-destructive" />
                ) : (
                  <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0 text-amber-500" />
                )}
                <div className="min-w-0 normal-case">
                  <p className="text-xs font-semibold tracking-normal text-foreground">
                    {alert.kind === "deviceOffline" ? t("deviceOffline.title") : t("sensorAnomaly.title")}
                  </p>
                  <p className="text-xs font-normal tracking-normal text-muted-foreground">
                    {alert.kind === "deviceOffline"
                      ? t("deviceOffline.description", { minutes: alert.minutes })
                      : t("sensorAnomaly.description", {
                          metric: td(`sensorCards.${METRIC_LABEL_KEYS[alert.metric]}.label`),
                          value: alert.value,
                        })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
