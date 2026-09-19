"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useDeviceStatus } from "@/hooks/useDeviceStatus"
import { useSetPumpMode } from "@/hooks/useSetPumpMode"
import type { PumpMode } from "@/types/device"

// Lets Najmi switch the pump between Auto (apps/api's POST /sensor
// handler decides based on dry_threshold, see
// applyAutoPumpDecision) and Manual (only the on/off button in
// SectionCards changes it), and adjust dry_threshold itself. A
// separate card from SectionCards' compact metric grid on purpose --
// this is a settings surface, not an at-a-glance reading.
export function PumpSettingsCard() {
  const t = useTranslations("dashboard")
  const deviceQuery = useDeviceStatus()
  const setPumpMode = useSetPumpMode()

  const mode: PumpMode = deviceQuery.data?.mode ?? "manual"
  const savedThreshold = deviceQuery.data?.dry_threshold

  const [thresholdInput, setThresholdInput] = useState("")
  // Tracks which server value thresholdInput was last synced from, so
  // the sync below only fires when savedThreshold actually changes --
  // adjusting state during render (React's documented alternative to
  // an effect here), not after commit, so it never clobbers what
  // Najmi is actively typing and never triggers the extra render an
  // effect-based sync would.
  const [syncedThreshold, setSyncedThreshold] = useState<number | undefined>(
    undefined
  )

  if (savedThreshold !== undefined && savedThreshold !== syncedThreshold) {
    setSyncedThreshold(savedThreshold)
    setThresholdInput(String(savedThreshold))
  }

  function handleModeChange(nextMode: PumpMode) {
    if (nextMode === mode) return
    setPumpMode.mutate({ mode: nextMode })
  }

  function handleSaveThreshold() {
    const parsed = Number(thresholdInput)
    if (Number.isNaN(parsed)) return
    setPumpMode.mutate(
      { mode, dryThreshold: parsed },
      { onSuccess: () => toast.success(t("pumpControl.threshold.saved")) }
    )
  }

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>{t("pumpControl.mode.label")}</CardTitle>
        <CardDescription>{t("pumpControl.threshold.description")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={mode === "manual" ? "secondary" : "outline"}
            disabled={setPumpMode.isPending || deviceQuery.isLoading}
            onClick={() => handleModeChange("manual")}
          >
            {t("pumpControl.mode.manual")}
          </Button>
          <Button
            size="sm"
            variant={mode === "auto" ? "secondary" : "outline"}
            disabled={setPumpMode.isPending || deviceQuery.isLoading}
            onClick={() => handleModeChange("auto")}
          >
            {t("pumpControl.mode.auto")}
          </Button>
        </div>
        <div className="flex items-end gap-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="dry-threshold">{t("pumpControl.threshold.label")}</Label>
            <Input
              id="dry-threshold"
              type="number"
              min={0}
              max={100}
              className="h-9 w-24"
              value={thresholdInput}
              onChange={(event) => setThresholdInput(event.target.value)}
              disabled={deviceQuery.isLoading}
            />
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={setPumpMode.isPending || deviceQuery.isLoading}
            onClick={handleSaveThreshold}
          >
            {t("pumpControl.threshold.save")}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
