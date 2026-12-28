"use client"

import { useMutation } from "@tanstack/react-query"
import { useTranslations } from "next-intl"
import { toast } from "sonner"

import { IncubatorDemoCard } from "@/components/incubator-demo-card"
import { IncubatorServoTestCard } from "@/components/incubator-servo-test-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useIncubator } from "@/hooks/useIncubator"
import { useRelativeSeconds } from "@/hooks/useRelativeSeconds"
import { setIncubator } from "@/lib/api/client"
import type { IncubatorPatch } from "@/types/incubator"

// The board syncs every 3 seconds.
const OFFLINE_AFTER_SECONDS = 20

export default function IncubatorPage() {
  const t = useTranslations("incubator")
  const tDevice = useTranslations("dashboard.deviceStatus")
  const query = useIncubator()
  const data = query.data
  const seconds = useRelativeSeconds(data?.last_seen_at)
  const isOnline = seconds !== null && seconds <= OFFLINE_AFTER_SECONDS

  // No optimistic update: a heater switch should only show what was saved.
  const mutation = useMutation<void, Error, IncubatorPatch>({
    mutationFn: setIncubator,
    onSuccess: () => query.refetch(),
    onError: () => toast.error(t("updateFailed"), { id: "incubator-failed" }),
  })
  const locked = !isOnline || !data || mutation.isPending

  const outputs = [
    { key: "heater_on", label: t("heater"), active: data?.heater_state },
    { key: "mist_on", label: t("mist"), active: data?.mist_state },
    { key: "fan_on", label: t("fan"), active: data?.fan_state },
  ] as const

  function reading(value: number | null | undefined, unit: string) {
    return value == null ? "-" : `${value}${unit}`
  }

  return (
    <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
      <div className="flex flex-col gap-2 px-4 lg:px-6">
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="text-muted-foreground text-sm">{t("description")}</p>
        <div>
          <Badge variant={isOnline ? "outline" : "destructive"}>
            {isOnline ? tDevice("online") : tDevice("offline")}
          </Badge>
          {data?.demo && (
            <Badge variant="destructive" className="ml-2">
              {t("demo.badge")}
            </Badge>
          )}
        </div>
        {!query.isLoading && !isOnline && (
          <p className="text-muted-foreground text-sm">{t("offlineNotice")}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 px-4 lg:px-6">
        <Card>
          <CardHeader>
            <CardDescription>{t("temperature")}</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {reading(data?.temperature, " °C")}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>{t("humidity")}</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {reading(data?.humidity, " %")}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 px-4 @3xl/main:grid-cols-2 lg:px-6">
        <Card>
          <CardHeader>
            <CardTitle>{t("control.title")}</CardTitle>
            <CardDescription>
              {data?.manual ? t("control.manualNote") : t("control.autoNote")}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2">
              {[false, true].map((manual) => (
                <Button
                  key={String(manual)}
                  variant={data?.manual === manual ? "default" : "outline"}
                  disabled={locked}
                  // Manual starts from what is running now, so switching mode
                  // does not change any output.
                  onClick={() =>
                    mutation.mutate(
                      manual && data
                        ? {
                            manual,
                            heater_on: data.heater_state,
                            mist_on: data.mist_state,
                            fan_on: data.fan_state,
                          }
                        : { manual }
                    )
                  }
                >
                  {manual ? t("manual") : t("auto")}
                </Button>
              ))}
            </div>
            {outputs.map((output) => (
              <div
                key={output.key}
                className="flex items-center justify-between gap-3 rounded-lg border p-3"
              >
                <div className="flex flex-col">
                  <span className="font-medium">{output.label}</span>
                  <span className="text-muted-foreground text-sm">
                    {output.active ? t("on") : t("off")}
                  </span>
                </div>
                <Button
                  variant="outline"
                  disabled={locked || !data?.manual}
                  onClick={() =>
                    data && mutation.mutate({ [output.key]: !data[output.key] })
                  }
                >
                  {data?.[output.key] ? t("turnOff") : t("turnOn")}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <IncubatorDemoCard
          data={data}
          locked={locked}
          onChange={(patch) => mutation.mutate(patch)}
        />

        <IncubatorServoTestCard
          locked={locked}
          onChange={(patch) => mutation.mutate(patch)}
        />

        <Card>
          <CardHeader>
            <CardTitle>{t("tray.title")}</CardTitle>
            <CardDescription>{t("tray.description")}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2">
              {[false, true].map((turn6h) => (
                <Button
                  key={String(turn6h)}
                  variant={data?.turn_6h === turn6h ? "default" : "outline"}
                  disabled={locked}
                  onClick={() => mutation.mutate({ turn_6h: turn6h })}
                >
                  {turn6h ? t("tray.every6h") : t("tray.every10s")}
                </Button>
              ))}
            </div>
            <Button
              variant="outline"
              disabled={locked || data?.hatching}
              onClick={() => data && mutation.mutate({ servo_on: !data.servo_on })}
            >
              {data?.servo_on ? t("tray.stop") : t("tray.start")}
            </Button>
            <Button
              variant="outline"
              disabled={locked}
              onClick={() => data && mutation.mutate({ hatching: !data.hatching })}
            >
              {data?.hatching ? t("tray.toEarly") : t("tray.toHatching")}
            </Button>
            <p className="text-muted-foreground text-sm">
              {data?.hatching ? t("tray.hatchingNote") : t("tray.earlyNote")}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
