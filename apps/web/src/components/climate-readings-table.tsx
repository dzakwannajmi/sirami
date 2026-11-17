"use client"

import { useTranslations } from "next-intl"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useClimateHistory } from "@/hooks/useClimateHistory"

const ROW_COUNT = 10

// The newest saved readings, as plain rows. Reads the 24 hour history, so it
// shares its query (and cache entry) with the chart when that is on 24h.
export function ClimateReadingsTable() {
  const t = useTranslations("climate")
  const historyQuery = useClimateHistory(24)

  const rows = (historyQuery.data ?? []).slice(-ROW_COUNT).reverse()

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("table.title")}</CardTitle>
        <CardDescription>{t("table.description")}</CardDescription>
      </CardHeader>
      <CardContent>
        {historyQuery.isLoading ? (
          <p className="text-muted-foreground text-sm">{t("loading")}</p>
        ) : rows.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t("table.empty")}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("table.time")}</TableHead>
                <TableHead>{t("temperature")}</TableHead>
                <TableHead>{t("humidity")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((reading) => (
                <TableRow key={reading.id}>
                  <TableCell>{new Date(reading.recorded_at).toLocaleString()}</TableCell>
                  <TableCell className="tabular-nums">{reading.temperature}°C</TableCell>
                  <TableCell className="tabular-nums">{reading.humidity}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
