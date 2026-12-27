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
            onChange(data.demo ? { demo: false } : { demo: true, manual: false })
          }
        >
          {data?.demo ? t("demo.stop") : t("demo.start")}
        </Button>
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
