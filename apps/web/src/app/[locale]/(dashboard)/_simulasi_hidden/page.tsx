"use client"

import { useTranslations } from "next-intl"
import { ExternalLinkIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

// Wokwi has no officially supported embed mode (unlike Tinkercad) --
// this is the plain project URL used directly as an iframe src, which
// works in practice but is unsupported by Wokwi and could stop working
// if they ever add framing restrictions. The "Buka di Wokwi" link
// below is a deliberate fallback for exactly that case, not decoration.
const WOKWI_PROJECT_URL = "https://wokwi.com/projects/475222870283240449"

export default function SimulasiPage() {
  const t = useTranslations("simulation")

  return (
    <div className="flex flex-col gap-4 px-4 py-4 lg:px-6 md:py-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
          <CardDescription>{t("description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-md border">
            <iframe
              src={WOKWI_PROJECT_URL}
              title={t("title")}
              loading="lazy"
              className="h-[600px] w-full"
              style={{ border: 0 }}
            />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{t("playHint")}</p>
        </CardContent>
        <CardFooter className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">{t("note")}</p>
          <Button variant="outline" size="sm" render={
            <a href={WOKWI_PROJECT_URL} target="_blank" rel="noopener noreferrer" />
          }>
            {t("openInWokwi")}
            <ExternalLinkIcon />
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
