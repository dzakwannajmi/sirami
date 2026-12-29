import { useTranslations } from "next-intl"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const PROJECT_URL = "https://app.cirkitdesigner.com/project/320756cb-9b47-42ff-bfd8-114e25ccd04e"

export function WiringCard() {
  const t = useTranslations("dashboard.wiring")

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>
          {t("description")}{" "}
          <a href={PROJECT_URL} target="_blank" rel="noreferrer" className="underline underline-offset-4">
            {t("open")}
          </a>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <iframe
          src={`${PROJECT_URL}?view=interactive_preview`}
          title={t("title")}
          loading="lazy"
          className="aspect-video min-h-[400px] w-full rounded-lg border"
        />
      </CardContent>
    </Card>
  )
}
