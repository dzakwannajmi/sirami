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

// Sirami is a single-device setup (no device_id column, see
// supabase/migrations), so a "device distribution" donut like the
// shadcn dashboard-01 reference doesn't translate directly. The
// closest real analysis this data supports is how the pump has
// actually been triggered recently: manual (button in the UI) vs
// auto (the dry_threshold logic in apps/api) -- reusing the same
// pump_activity feed PumpActivityLog already subscribes to, no new
// schema or endpoint needed.
export function DeviceAnalyticsCard() {
  const t = useTranslations("dashboard")
  const activityQuery = usePumpActivity()

  const activity = activityQuery.data ?? []
  const manualCount = activity.filter((row) => row.source === "manual").length
  const autoCount = activity.filter((row) => row.source === "auto").length
  const hasData = manualCount + autoCount > 0

  const chartData = [
    { source: "manual", count: manualCount, fill: "var(--color-manual)" },
    { source: "auto", count: autoCount, fill: "var(--color-auto)" },
  ]

  const chartConfig = {
    count: { label: t("deviceAnalytics.count") },
    manual: { label: t("activityLog.source.manual"), color: "var(--primary)" },
    auto: { label: t("activityLog.source.auto"), color: "var(--chart-2)" },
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
        ) : !hasData ? (
          <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
            {t("deviceAnalytics.noData")}
          </div>
        ) : (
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
        )}
      </CardContent>
    </Card>
  )
}
