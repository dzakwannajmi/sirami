"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DEMO_LIMITS,
  type DemoField,
  type Incubator,
  type IncubatorPatch,
} from "@/types/incubator"

type Props = {
  data: Incubator | null | undefined
  locked: boolean
  onChange: (patch: IncubatorPatch) => void
}

// One press per situation the board reacts to. The values sit clearly on one
// side of the firmware thresholds: heater below 37 °C, mist below 50 % (70 %
// while hatching), fan above 80 %.
const PRESETS = [
  { key: "normal", temperature: 38, humidity: 65, hatching: false },
  { key: "cold", temperature: 30, humidity: 65, hatching: false },
  { key: "dry", temperature: 38, humidity: 40, hatching: false },
  { key: "humid", temperature: 38, humidity: 90, hatching: false },
  { key: "coldDry", temperature: 30, humidity: 40, hatching: false },
  { key: "coldHumid", temperature: 30, humidity: 90, hatching: false },
  { key: "hatching", temperature: 38, humidity: 60, hatching: true },
] as const

// Replaces the sensor readings with two sliders so the board's automatic
// rules can be shown live.
export function IncubatorDemoCard({ data, locked, onChange }: Props) {
  const t = useTranslations("incubator")
  // Value of a slider being dragged; saved on release.
  const [drafts, setDrafts] = useState<Partial<Record<DemoField, number>>>({})

  const sliders = [
    { field: "demo_temperature", label: t("temperature"), unit: " °C" },
    { field: "demo_humidity", label: t("humidity"), unit: " %" },
  ] as const

  function commit(field: DemoField) {
    const value = drafts[field]
    if (value === undefined) return
    onChange({ [field]: value })
    setDrafts((current) => ({ ...current, [field]: undefined }))
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("demo.title")}</CardTitle>
        <CardDescription>{t("demo.description")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Button
          variant={data?.demo ? "default" : "outline"}
          disabled={locked}
          // Demo shows the automatic rules, so it also leaves manual mode.
          onClick={() =>
            data &&
            onChange(data.demo ? { demo: false, hatching: false } : { demo: true, manual: false })
          }
        >
          {data?.demo ? t("demo.stop") : t("demo.start")}
        </Button>
        <div className="grid grid-cols-2 gap-2">
          {PRESETS.map((preset) => {
            const active =
              !!data?.demo &&
              data.demo_temperature === preset.temperature &&
              data.demo_humidity === preset.humidity &&
              data.hatching === preset.hatching
            return (
              <Button
                key={preset.key}
                variant={active ? "default" : "outline"}
                className="h-auto flex-col items-start gap-0 py-2 text-left whitespace-normal"
                disabled={locked}
                onClick={() => {
                  setDrafts({})
                  onChange({
                    demo: true,
                    manual: false,
                    hatching: preset.hatching,
                    demo_temperature: preset.temperature,
                    demo_humidity: preset.humidity,
                  })
                }}
              >
                <span>{t(`demo.presets.${preset.key}.label`)}</span>
                <span className="text-xs font-normal opacity-70">
                  {t(`demo.presets.${preset.key}.result`)}
                </span>
              </Button>
            )
          })}
        </div>
        {sliders.map(({ field, label, unit }) => {
          const value = drafts[field] ?? data?.[field] ?? DEMO_LIMITS[field].min
          return (
            <label key={field} className="flex flex-col gap-2 rounded-lg border p-3">
              <span className="flex justify-between font-medium">
                {label}
                <span className="tabular-nums">
                  {value}
                  {unit}
                </span>
              </span>
              <input
                type="range"
                min={DEMO_LIMITS[field].min}
                max={DEMO_LIMITS[field].max}
                step={1}
                value={value}
                disabled={!data?.demo || !data}
                className="accent-primary h-2 w-full cursor-pointer"
                onChange={(event) =>
                  setDrafts((current) => ({
                    ...current,
                    [field]: Number(event.target.value),
                  }))
                }
                onPointerUp={() => commit(field)}
                onKeyUp={() => commit(field)}
                onBlur={() => commit(field)}
              />
            </label>
          )
        })}
      </CardContent>
    </Card>
  )
}
