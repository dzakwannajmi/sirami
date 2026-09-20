"use client"

import { MoonIcon, SunIcon } from "lucide-react"
import { useTheme } from "next-themes"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"

// Moved here from the sidebar (NavSettings) back to the top bar per
// Najmi's request, now grouped with search and notifications on the
// right instead of living in the sidebar footer.
export function ThemeToggle() {
  const t = useTranslations("nav")
  const { resolvedTheme, setTheme } = useTheme()

  function toggleTheme() {
    setTheme(resolvedTheme === "dark" ? "light" : "dark")
  }

  return (
    <Button variant="ghost" size="icon" aria-label={t("theme")} onClick={toggleTheme}>
      {/* CSS-only swap driven by the .dark class next-themes toggles on
          <html> -- avoids a client-only "mounted" state just to dodge
          the server/client render mismatch a JS-driven icon choice
          would otherwise need before hydration settles. */}
      <SunIcon className="dark:hidden" />
      <MoonIcon className="hidden dark:block" />
    </Button>
  )
}
