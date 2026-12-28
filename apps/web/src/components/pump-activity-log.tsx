"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"

import { RowLimitSelect } from "@/components/row-limit-select"
import { Badge } from "@/components/ui/badge"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { usePumpActivity } from "@/hooks/usePumpActivity"

// Plain read-only log of the latest pump state changes (10 unless more is picked), deliberately
// without sorting/pagination like SensorHistoryTable has -- this is a
// short supplementary list, not a primary data table, so those
// features would just add UI for no real need (anti-over-engineering
// guardrail, CLAUDE.md 8).
export function PumpActivityLog() {
  const t = useTranslations("dashboard")
  const [limit, setLimit] = useState(10)
  const activityQuery = usePumpActivity(limit)
  const rows = activityQuery.data ?? []

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>{t("activityLog.title")}</CardTitle>
        <CardDescription>{t("history.description24h")}</CardDescription>
        <CardAction>
          <RowLimitSelect value={limit} onChange={setLimit} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>{t("table.columns.time")}</TableHead>
                <TableHead>{t("pumpControl.label")}</TableHead>
                <TableHead>{t("pumpControl.mode.label")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activityQuery.isLoading ? (
                <TableRow>
                  <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
                    {t("loading")}
                  </TableCell>
                </TableRow>
              ) : rows.length ? (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      {new Date(row.changed_at).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </TableCell>
                    <TableCell>
                      <Badge variant={row.pump_on ? "outline" : "secondary"}>
                        {row.pump_on ? t("activityLog.turnedOn") : t("activityLog.turnedOff")}
                      </Badge>
                    </TableCell>
                    <TableCell>{t(`activityLog.source.${row.source}`)}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
                    {t("activityLog.empty")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
