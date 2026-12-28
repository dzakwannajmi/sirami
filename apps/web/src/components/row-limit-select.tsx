"use client"

import { useTranslations } from "next-intl"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const ROW_LIMITS = [10, 20, 50, 100]

type Props = {
  value: number
  onChange: (value: number) => void
}

export function RowLimitSelect({ value, onChange }: Props) {
  const t = useTranslations("dashboard.table")

  return (
    <Select value={value} onValueChange={(next) => onChange(Number(next))}>
      <SelectTrigger size="sm" className="w-32" aria-label={t("rowsPerPage")}>
        <SelectValue>{(limit: number) => `${limit} ${t("rows")}`}</SelectValue>
      </SelectTrigger>
      <SelectContent className="rounded-xl">
        {ROW_LIMITS.map((limit) => (
          <SelectItem key={limit} value={limit} className="rounded-lg">
            {limit} {t("rows")}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
