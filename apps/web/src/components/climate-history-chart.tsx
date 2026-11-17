"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { Area, AreaChart, XAxis } from "recharts"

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
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useClimateHistory } from "@/hooks/useClimateHistory"

// At one reading a minute, 24 hours is 1440 rows, under the query's row cap.
const RANGE_OPTIONS = [
  { key: "1h", hours: 1 },
  { key: "6h", hours: 6 },
  { key: "24h", hours: 24 },
] as const

type RangeKey = (typeof RANGE_OPTIONS)[number]["key"]

const METRIC_OPTIONS = [
  { key: "temperature", unit: "°C" },
  { key: "humidity", unit: "%" },
] as const

type MetricKey = (typeof METRIC_OPTIONS)[number]["key"]

export function ClimateHistoryChart() {
  const t = useTranslations("climate")
  const [range, setRange] = React.useState<RangeKey>("6h")
  const [metric, setMetric] = React.useState<MetricKey>("temperature")

  const hours = RANGE_OPTIONS.find((option) => option.key === range)!.hours
  const unit = METRIC_OPTIONS.find((option) => option.key === metric)!.unit
  const historyQuery = useClimateHistory(hours)

  const chartData = (historyQuery.data ?? []).map((reading) => ({
    recorded_at: reading.recorded_at,
    value: reading[metric],
  }))

  const chartConfig = {
    value: {
      label: t(metric),
      color: "var(--brand)",
    },
  } satisfies ChartConfig

  function timeLabel(value: string) {
    return new Date(value).toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>{t("chart.title")}</CardTitle>
        <CardDescription>{t("chart.description")}</CardDescription>
        <CardAction className="flex flex-wrap items-center gap-2">
          <ToggleGroup
            multiple={false}
            value={[metric]}
            onValueChange={(value) => {
              if (value[0]) setMetric(value[0] as MetricKey)
            }}
            variant="outline"
            aria-label={t("chart.metricLabel")}
          >
            {METRIC_OPTIONS.map((option) => (
              <ToggleGroupItem key={option.key} value={option.key}>
                {t(option.key)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <ToggleGroup
            multiple={false}
            value={[range]}
            onValueChange={(value) => {
              if (value[0]) setRange(value[0] as RangeKey)
            }}
            variant="outline"
            aria-label={t("chart.rangeLabel")}
          >
            {RANGE_OPTIONS.map((option) => (
              <ToggleGroupItem key={option.key} value={option.key}>
                {t(`chart.range.${option.key}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        {historyQuery.isLoading ? (
          <div className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
            {t("loading")}
          </div>
        ) : chartData.length === 0 ? (
          <div className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
            {t("chart.noData")}
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-[250px] w-full bg-[image:radial-gradient(circle,var(--border)_1px,transparent_1px)] [background-size:18px_18px]"
          >
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="fillClimate" x1="0" y1="0" x2="0" y2="1">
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
                tickFormatter={timeLabel}
              />
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    labelFormatter={(value) => timeLabel(String(value))}
                    formatter={(value) => `${value}${unit}`}
                    indicator="dot"
                  />
                }
              />
              <Area
                dataKey="value"
                type="monotone"
                fill="url(#fillClimate)"
                stroke="var(--color-value)"
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
