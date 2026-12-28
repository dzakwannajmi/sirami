"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { Area, AreaChart, XAxis } from "recharts"

import { useSensorHistory } from "@/hooks/useSensorHistory"
import { sampleSensorSeries } from "@/lib/chart-sample-data"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { SensorReading } from "@/types/sensor"

const RANGE_OPTIONS = [
  { key: "24h", hours: 24 },
  { key: "7d", hours: 24 * 7 },
  { key: "30d", hours: 24 * 30 },
] as const

type RangeKey = (typeof RANGE_OPTIONS)[number]["key"]

const METRIC_OPTIONS = [
  { key: "soilMoisture", field: "soil_moisture", unit: "%" },
  { key: "temperature", field: "temperature", unit: "°C" },
  { key: "airHumidity", field: "air_humidity", unit: "%" },
  { key: "light", field: "light_level", unit: " lux" },
] as const

type MetricKey = (typeof METRIC_OPTIONS)[number]["key"]

function hoursFor(range: RangeKey): number {
  return RANGE_OPTIONS.find((option) => option.key === range)!.hours
}

function optionFor(metric: MetricKey) {
  return METRIC_OPTIONS.find((option) => option.key === metric)!
}

// Below this many real points, the range/metric combo barely looks
// like a chart -- fall back to sample data instead of a blank "no
// data" box, per Najmi's request, always labeled "data contoh" so
// it's never mistaken for a live reading.
const MIN_REAL_POINTS = 2

// More sample points for longer ranges so the fallback curve doesn't
// look sparser than the real chart would at that zoom level.
function samplePointsFor(hours: number): number {
  if (hours <= 24) return 12
  if (hours <= 24 * 7) return 14
  return 20
}

export function ChartAreaInteractive() {
  const t = useTranslations("dashboard")
  const [range, setRange] = React.useState<RangeKey>("24h")
  const [metric, setMetric] = React.useState<MetricKey>("soilMoisture")

  const hours = hoursFor(range)
  const { field, unit } = optionFor(metric)
  const historyQuery = useSensorHistory(hours)

  const realData = (historyQuery.data ?? []).flatMap((reading: SensorReading) => {
    const value = reading[field]
    return value === null ? [] : [{ recorded_at: reading.recorded_at, value }]
  })
  // No light option when the newest reading has none.
  const hasLight = historyQuery.data?.at(-1)?.light_level !== null
  const isSample = !historyQuery.isLoading && realData.length < MIN_REAL_POINTS
  const chartData = isSample ? sampleSensorSeries(field, hours, samplePointsFor(hours)) : realData

  const chartConfig = {
    value: {
      label: t(`sensorCards.${metric}.label`),
      color: "var(--brand)",
    },
  } satisfies ChartConfig

  function tickFormatter(value: string) {
    const date = new Date(value)
    return hours <= 24
      ? date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
      : date.toLocaleDateString(undefined, { month: "short", day: "numeric" })
  }

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>{t("history.title")}</CardTitle>
        <CardDescription>
          {t(`history.description${range}`)}
          {isSample && ` — ${t("sampleDataNote")}`}
        </CardDescription>
        <CardAction className="flex flex-wrap items-center gap-2">
          <Select value={metric} onValueChange={(value) => setMetric(value as MetricKey)}>
            <SelectTrigger className="w-40" size="sm" aria-label={t("history.metricLabel")}>
              <SelectValue>
                {(value: MetricKey) => t(`sensorCards.${value}.label`)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              {METRIC_OPTIONS.filter((option) => hasLight || option.key !== "light").map((option) => (
                <SelectItem key={option.key} value={option.key} className="rounded-lg">
                  {t(`sensorCards.${option.key}.label`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <ToggleGroup
            multiple={false}
            value={[range]}
            onValueChange={(value) => {
              if (value[0]) setRange(value[0] as RangeKey)
            }}
            variant="outline"
            className="hidden *:data-[slot=toggle-group-item]:px-4! @[767px]/card:flex"
          >
            {RANGE_OPTIONS.map((option) => (
              <ToggleGroupItem key={option.key} value={option.key}>
                {t(`history.range.${option.key}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Select value={range} onValueChange={(value) => setRange(value as RangeKey)}>
            <SelectTrigger
              className="flex w-32 @[767px]/card:hidden"
              size="sm"
              aria-label={t("history.rangeLabel")}
            >
              <SelectValue>
                {(value: RangeKey) => t(`history.range.${value}`)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              {RANGE_OPTIONS.map((option) => (
                <SelectItem key={option.key} value={option.key} className="rounded-lg">
                  {t(`history.range.${option.key}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        {historyQuery.isLoading ? (
          <div className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
            {t("loading")}
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-[250px] w-full bg-[image:radial-gradient(circle,var(--border)_1px,transparent_1px)] [background-size:18px_18px]"
          >
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="fillValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-value)" stopOpacity={1.0} />
                  <stop offset="95%" stopColor="var(--color-value)" stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="recorded_at"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={32}
                tickFormatter={tickFormatter}
              />
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    labelFormatter={(value) => tickFormatter(String(value))}
                    formatter={(value) => `${value}${unit}`}
                    indicator="dot"
                  />
                }
              />
              <Area
                dataKey="value"
                type="natural"
                fill="url(#fillValue)"
                stroke="var(--color-value)"
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
