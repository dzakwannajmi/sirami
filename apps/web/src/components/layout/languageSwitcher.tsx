"use client"

import { useParams } from "next/navigation"
import { useTranslations } from "next-intl"

import {
  Combobox,
  ComboboxContent,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from "@/components/ui/combobox"
import { locales, type Locale } from "@/lib/i18n/config"
import { usePathname, useRouter } from "@/lib/i18n/navigation"

export function LanguageSwitcher({
  triggerClassName = "w-32",
}: {
  triggerClassName?: string
}) {
  const t = useTranslations("languageSwitcher")
  const pathname = usePathname()
  const router = useRouter()
  const params = useParams()
  const activeLocale = params.locale as Locale

  return (
    <Combobox
      items={locales}
      value={activeLocale}
      onValueChange={(value) => {
        if (value) router.replace(pathname, { locale: value })
      }}
    >
      <ComboboxTrigger aria-label={t("label")} className={triggerClassName}>
        <ComboboxValue>{(value: Locale) => t(value)}</ComboboxValue>
      </ComboboxTrigger>
      <ComboboxContent>
        <ComboboxList>
          {locales.map((locale) => (
            <ComboboxItem key={locale} value={locale}>
              {t(locale)}
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
