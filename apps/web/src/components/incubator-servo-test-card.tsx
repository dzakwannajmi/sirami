"use client"

import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { SERVO_TESTS, type IncubatorPatch } from "@/types/incubator"

type Props = {
  locked: boolean
  onChange: (patch: IncubatorPatch) => void
}

// Runs the tray servo through a fixed movement once.
export function IncubatorServoTestCard({ locked, onChange }: Props) {
  const t = useTranslations("incubator.servoTest")

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-2">
        {SERVO_TESTS.map((test) => (
          <Button
            key={test}
            variant="outline"
            className={test === "full" ? "col-span-2" : undefined}
            disabled={locked}
            onClick={() => onChange({ servo_test: test })}
          >
            {test === "full" ? t("full") : `${test}°`}
          </Button>
        ))}
      </CardContent>
    </Card>
  )
}
