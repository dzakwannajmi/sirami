"use client"

import { useParams } from "next/navigation"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import { locales } from "@/lib/i18n/config"
import { usePathname, useRouter } from "@/lib/i18n/navigation"

export function LanguageSwitcher() {
  const t = useTranslations("languageSwitcher")
  const pathname = usePathname()
  const router = useRouter()
  const params = useParams()
  const activeLocale = params.locale as string

  return (
    <div className="flex items-center gap-1" aria-label={t("label")}>
      {locales.map((locale) => (
        <Button
          key={locale}
          type="button"
          size="sm"
          variant={locale === activeLocale ? "default" : "outline"}
          onClick={() => router.replace(pathname, { locale })}
        >
          {t(locale)}
        </Button>
      ))}
    </div>
  )
}
