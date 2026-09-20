"use client"

import { useTranslations } from "next-intl"
import { Cell, Pie, PieChart } from "recharts"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { usePumpActivity } from "@/hooks/usePumpActivity"
import { SAMPLE_PUMP_ACTIVITY_SPLIT } from "@/lib/chart-sample-data"

// Sirami is a single-device setup (no device_id column, see
// supabase/migrations), so a "device distribution" donut like the
// shadcn dashboard-01 reference doesn't translate directly. The
// closest real analysis this data supports is how the pump has
// actually been triggered recently: manual (button in the UI) vs
// auto (the dry_threshold logic in apps/api) -- reusing the same
// pump_activity feed PumpActivityLog already subscribes to, no new
// schema or endpoint needed.
//
// Colors use the app's emerald brand accent (--brand) for "manual"
// and a lighter tint of it for "auto", per Najmi's request for a
// green, "fresh" chart look -- previously --brand was scoped to CTA
// buttons only (see globals.css).
export function DeviceAnalyticsCard() {
  const t = useTranslations("dashboard")
  const activityQuery = usePumpActivity()

  const activity = activityQuery.data ?? []
  const realManualCount = activity.filter((row) => row.source === "manual").length
  const realAutoCount = activity.filter((row) => row.source === "auto").length
  const hasRealData = realManualCount + realAutoCount > 0

  const isSample = !hasRealData
  const manualCount = isSample ? SAMPLE_PUMP_ACTIVITY_SPLIT.manual : realManualCount
  const autoCount = isSample ? SAMPLE_PUMP_ACTIVITY_SPLIT.auto : realAutoCount

  const chartData = [
    { source: "manual", count: manualCount, fill: "var(--color-manual)" },
    { source: "auto", count: autoCount, fill: "var(--color-auto)" },
  ]

  const chartConfig = {
    count: { label: t("deviceAnalytics.count") },
    manual: { label: t("activityLog.source.manual"), color: "var(--brand)" },
    auto: { label: t("activityLog.source.auto"), color: "color-mix(in srgb, var(--brand) 45%, var(--background) 55%)" },
  } satisfies ChartConfig

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>{t("deviceAnalytics.title")}</CardTitle>
        <CardDescription>{t("deviceAnalytics.description")}</CardDescription>
      </CardHeader>
      <CardContent>
        {activityQuery.isLoading ? (
          <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
            {t("loading")}
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <ChartContainer config={chartConfig} className="mx-auto aspect-square h-[200px]">
              <PieChart>
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent hideLabel nameKey="source" />}
                />
                <Pie data={chartData} dataKey="count" nameKey="source" innerRadius={50} strokeWidth={2}>
                  {chartData.map((entry) => (
                    <Cell key={entry.source} fill={entry.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            {isSample && (
              <span className="text-center text-[10px] text-muted-foreground">
                {t("sampleDataNote")}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
