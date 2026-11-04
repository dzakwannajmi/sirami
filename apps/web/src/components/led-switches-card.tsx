"use client"

import { useRef, useState } from "react"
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
import type { LedControlPatch } from "@/types/led"

type LedNumber = 1 | 2

// While a slider is being dragged, send the value at most this often so
// the LED follows the finger without flooding apps/api. The final value
// is always sent on release.
const LIVE_UPDATE_INTERVAL_MS = 150

// One on/off switch and one brightness slider per LED. Touching either
// while a light effect is running stops the effect and leaves only that
// LED lit, the same way a manual pump click overrides Auto mode.
export function LedSwitchesCard() {
  const t = useTranslations("leds")
  const ledQuery = useLedControl()
  const setLed = useSetLedControl()

  // Value of the slider currently being dragged, per LED. Overrides the
  // stored value so the thumb does not jump back mid-drag.
  const [drafts, setDrafts] = useState<Partial<Record<LedNumber, number>>>({})
  const lastLiveUpdateAt = useRef(0)

  const led = ledQuery.data
  const effectRunning = led != null && led.effect !== "none"
  // While the board is off or unreachable, nothing a user sends would be
  // acted on, so every control stays locked until it polls again.
  const isOnline = useLedDeviceOnline(led?.last_seen_at)
  const controlsDisabled = !isOnline || ledQuery.isLoading || !led

  function send(patch: LedControlPatch) {
    // The board can drop out in the middle of a slider drag.
    if (!isOnline) return
    setLed.mutate(patch, {
      onError: () => toast.error(t("updateFailed"), { id: "led-update-failed" }),
    })
  }

  // Patch that applies to one LED. If an effect was running, the other LED
  // is switched off so only the LED the user touched stays lit.
  function patchFor(
    ledNumber: LedNumber,
    on: boolean,
    brightness?: number
  ): LedControlPatch {
    const patch: LedControlPatch = { effect: "none" }
    if (ledNumber === 1) {
      patch.led1_on = on
      if (brightness !== undefined) patch.led1_brightness = brightness
      if (effectRunning) patch.led2_on = false
    } else {
      patch.led2_on = on
      if (brightness !== undefined) patch.led2_brightness = brightness
      if (effectRunning) patch.led1_on = false
    }
    return patch
  }

  function handleToggle(ledNumber: LedNumber, isOn: boolean, brightness: number) {
    const next = effectRunning ? true : !isOn
    // Turning on a LED whose slider was left at 0 would look like nothing
    // happened, so bring it to full brightness.
    send(patchFor(ledNumber, next, next && brightness === 0 ? 100 : undefined))
  }

  function handleSliderChange(ledNumber: LedNumber, value: number) {
    setDrafts((current) => ({ ...current, [ledNumber]: value }))
    const now = Date.now()
    if (now - lastLiveUpdateAt.current < LIVE_UPDATE_INTERVAL_MS) return
    lastLiveUpdateAt.current = now
    send(patchFor(ledNumber, value > 0, value))
  }

  function handleSliderCommit(ledNumber: LedNumber) {
    const value = drafts[ledNumber]
    if (value === undefined) return
    send(patchFor(ledNumber, value > 0, value))
    setDrafts((current) => {
      const next = { ...current }
      delete next[ledNumber]
      return next
    })
  }

  const leds = [
    {
      number: 1 as LedNumber,
      label: t("led1"),
      isOn: led?.led1_on ?? false,
      brightness: led?.led1_brightness ?? 100,
    },
    {
      number: 2 as LedNumber,
      label: t("led2"),
      isOn: led?.led2_on ?? false,
      brightness: led?.led2_brightness ?? 100,
    },
  ]

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>{t("switches.title")}</CardTitle>
        <CardDescription>{t("switches.description")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {leds.map((item) => {
          const shown = drafts[item.number] ?? item.brightness
          const lit = (item.isOn || drafts[item.number] !== undefined) && !effectRunning
          const litNow = lit && shown > 0 && isOnline
          return (
            <div
              key={item.number}
              className="flex flex-col gap-3 rounded-lg border p-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className={`size-3 rounded-full ${litNow ? "bg-primary" : "bg-muted"}`}
                    style={litNow ? { opacity: 0.25 + 0.75 * (shown / 100) } : undefined}
                  />
                  <div className="flex flex-col">
                    <span className="font-medium">{item.label}</span>
                    <span className="text-muted-foreground text-sm">
                      {!isOnline
                        ? t("deviceOffline")
                        : effectRunning
                        ? t("followingEffect")
                        : litNow
                          ? `${t("on")} · ${shown}%`
                          : t("off")}
                    </span>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={setLed.isPending || controlsDisabled}
                  onClick={() => handleToggle(item.number, lit, item.brightness)}
                >
                  {lit && !effectRunning ? t("turnOff") : t("turnOn")}
                </Button>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-muted-foreground text-xs">{t("dim")}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={shown}
                  aria-label={`${item.label} ${t("brightness")}`}
                  className="accent-primary h-2 w-full cursor-pointer"
                  disabled={controlsDisabled}
                  onChange={(event) =>
                    handleSliderChange(item.number, Number(event.target.value))
                  }
                  onPointerUp={() => handleSliderCommit(item.number)}
                  onKeyUp={() => handleSliderCommit(item.number)}
                  onBlur={() => handleSliderCommit(item.number)}
                />
                <span className="text-muted-foreground text-xs">{t("bright")}</span>
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
