"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  FlexRender,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table"
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from "lucide-react"

import { RowLimitSelect } from "@/components/row-limit-select"
import { useSensorHistory } from "@/hooks/useSensorHistory"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { SensorReading } from "@/types/sensor"

const RANGE_OPTIONS = [
  { key: "24h", hours: 24 },
  { key: "7d", hours: 24 * 7 },
  { key: "30d", hours: 24 * 30 },
] as const

type RangeKey = (typeof RANGE_OPTIONS)[number]["key"]

function hoursFor(range: RangeKey): number {
  return RANGE_OPTIONS.find((option) => option.key === range)!.hours
}

// Only the two features this table actually needs (sorting + pagination).
// Unlike the old boilerplate DataTable, there is no drag reordering, row
// selection, column visibility, or filtering here -- this is a plain,
// read-only log of real sensor_data rows.
const features = tableFeatures({
  rowPaginationFeature,
  rowSortingFeature,
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
})

const columnHelper = createColumnHelper<typeof features, SensorReading>()

function sortIcon(sorted: false | "asc" | "desc") {
  if (sorted === "asc") return <ArrowUpIcon className="size-3.5" />
  if (sorted === "desc") return <ArrowDownIcon className="size-3.5" />
  return <ArrowUpDownIcon className="size-3.5 text-muted-foreground/50" />
}

export function SensorHistoryTable() {
  const t = useTranslations("dashboard")
  const [range, setRange] = React.useState<RangeKey>("24h")
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: "recorded_at", desc: true },
  ])
  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })

  const hours = hoursFor(range)
  const historyQuery = useSensorHistory(hours)
  const data = historyQuery.data ?? []

  const columns = columnHelper.columns([
    columnHelper.accessor("recorded_at", {
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-3 h-8"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t("table.columns.time")}
          {sortIcon(column.getIsSorted())}
        </Button>
      ),
      cell: ({ getValue }) =>
        new Date(getValue()).toLocaleString(undefined, {
          dateStyle: "medium",
          timeStyle: "short",
        }),
    }),
    columnHelper.accessor("temperature", {
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-3 h-8"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t("sensorCards.temperature.label")}
          {sortIcon(column.getIsSorted())}
        </Button>
      ),
      cell: ({ getValue }) => `${getValue()}°C`,
    }),
    columnHelper.accessor("soil_moisture", {
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-3 h-8"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t("sensorCards.soilMoisture.label")}
          {sortIcon(column.getIsSorted())}
        </Button>
      ),
      cell: ({ getValue }) => `${getValue()}%`,
    }),
    columnHelper.accessor("air_humidity", {
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-3 h-8"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t("sensorCards.airHumidity.label")}
          {sortIcon(column.getIsSorted())}
        </Button>
      ),
      cell: ({ getValue }) => `${getValue()}%`,
    }),
    columnHelper.accessor("light_level", {
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-3 h-8"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          {t("sensorCards.light.label")}
          {sortIcon(column.getIsSorted())}
        </Button>
      ),
      cell: ({ getValue }) => (getValue() === null ? "-" : `${getValue()} lux`),
    }),
  ])

  const table = useTable({
    features,
    data,
    columns,
    state: {
      sorting,
      pagination,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  })

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>{t("table.title")}</CardTitle>
        <CardDescription>{t(`history.description${range}`)}</CardDescription>
        <CardAction>
          <Select value={range} onValueChange={(value) => setRange(value as RangeKey)}>
            <SelectTrigger className="w-32" size="sm" aria-label={t("history.rangeLabel")}>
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
      <CardContent className="flex flex-col gap-4">
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id}>
                      {header.isPlaceholder ? null : <FlexRender header={header} />}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {historyQuery.isLoading ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                    {t("loading")}
                  </TableCell>
                </TableRow>
              ) : table.getRowModel().rows.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getAllCells().map((cell) => (
                      <TableCell key={cell.id}>
                        <FlexRender cell={cell} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                    {t("history.noData")}
                </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm text-muted-foreground">
            {data.length} {t("table.rows")}
          </div>
          <div className="flex items-center gap-2">
            <RowLimitSelect
              value={table.state.pagination.pageSize}
              onChange={(pageSize) => setPagination({ pageIndex: 0, pageSize })}
            />
            <div className="flex w-fit items-center justify-center text-sm font-medium">
              {t("table.page")} {table.state.pagination.pageIndex + 1} {t("table.of")}{" "}
              {Math.max(table.getPageCount(), 1)}
            </div>
            <Button
              variant="outline"
              className="hidden size-8 lg:flex"
              size="icon"
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
            >
              <span className="sr-only">{t("table.firstPage")}</span>
              <ChevronsLeftIcon />
            </Button>
            <Button
              variant="outline"
              className="size-8"
              size="icon"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <span className="sr-only">{t("table.previousPage")}</span>
              <ChevronLeftIcon />
            </Button>
            <Button
              variant="outline"
              className="size-8"
              size="icon"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <span className="sr-only">{t("table.nextPage")}</span>
              <ChevronRightIcon />
            </Button>
            <Button
              variant="outline"
              className="hidden size-8 lg:flex"
              size="icon"
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
            >
              <span className="sr-only">{t("table.lastPage")}</span>
              <ChevronsRightIcon />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
