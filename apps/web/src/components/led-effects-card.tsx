"use client"

import { useTranslations } from "next-intl"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useLedControl } from "@/hooks/useLedControl"
import { useLedDeviceOnline } from "@/hooks/useLedDeviceOnline"
import { useSetLedControl } from "@/hooks/useSetLedControl"
import { LED_EFFECTS, type LedEffect } from "@/types/led"

// Picks the light effect the device runs on both LEDs. "Manual" (none)
// hands control back to the two switches in LedSwitchesCard.
export function LedEffectsCard() {
  const t = useTranslations("leds")
  const ledQuery = useLedControl()
  const setLed = useSetLedControl()

  const current: LedEffect = ledQuery.data?.effect ?? "none"
  const isOnline = useLedDeviceOnline(ledQuery.data?.last_seen_at)

  function selectEffect(effect: LedEffect) {
    if (!isOnline || effect === current) return
    setLed.mutate({ effect }, { onError: () => toast.error(t("updateFailed")) })
  }

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>{t("effects.title")}</CardTitle>
        <CardDescription>{t("effects.description")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2">
          {LED_EFFECTS.map((effect) => (
            <Button
              key={effect}
              size="sm"
              variant={effect === current ? "secondary" : "outline"}
              disabled={setLed.isPending || ledQuery.isLoading || !ledQuery.data || !isOnline}
              onClick={() => selectEffect(effect)}
            >
              {t(`effects.${effect}.label`)}
            </Button>
          ))}
        </div>
        <p className="text-muted-foreground text-sm">
          {t(`effects.${current}.description`)}
        </p>
      </CardContent>
    </Card>
  )
}
