"use client"

import * as React from "react"
import { Area, AreaChart } from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

interface MiniAreaChartProps {
  data: { recorded_at: string; value: number }[]
  unit: string
}

// Compact sparkline for a single stat card -- no axes or grid, just
// enough shape to show whether a metric is trending up, down, or flat
// over the loaded history window, with a hover tooltip for the exact
// value when a closer look is needed. Each instance needs its own
// gradient id (useId, colon-stripped per the convention ChartContainer
// itself already uses) since plain "url(#id)" references resolve to
// the FIRST matching id in the document -- without this every card's
// fill would silently copy whichever card renders its <defs> first.
//
// Color is the app's emerald brand accent (--brand), reused here at
// Najmi's request for a "fresh/light" chart look -- previously this
// token was scoped to CTA buttons only (see globals.css), now also
// used for chart series.
export function MiniAreaChart({ data, unit }: MiniAreaChartProps) {
  const gradientId = `fillMini-${React.useId().replace(/:/g, "")}`

  const chartConfig = {
    value: {
      label: unit.trim() || "value",
      color: "var(--brand)",
    },
  } satisfies ChartConfig

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-10 w-full">
      <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--color-value)" stopOpacity={0.4} />
            <stop offset="95%" stopColor="var(--color-value)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              hideLabel
              formatter={(value) => `${value}${unit}`}
              indicator="dot"
            />
          }
        />
        <Area
          dataKey="value"
          type="monotone"
          fill={`url(#${gradientId})`}
          stroke="var(--color-value)"
          strokeWidth={1.5}
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  )
}
