"use client"

import { useTranslations } from "next-intl"

import { ClimateCards } from "@/components/climate-cards"
import { ClimateHistoryChart } from "@/components/climate-history-chart"
import { ClimateReadingsTable } from "@/components/climate-readings-table"

export default function ClimatePage() {
  const t = useTranslations("climate")

  return (
    <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
      <div className="flex flex-col gap-2 px-4 lg:px-6">
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="text-muted-foreground text-sm">{t("description")}</p>
      </div>
      <ClimateCards />
      <div className="px-4 lg:px-6">
        <ClimateHistoryChart />
      </div>
      <div className="px-4 lg:px-6">
        <ClimateReadingsTable />
      </div>
    </div>
  )
}
