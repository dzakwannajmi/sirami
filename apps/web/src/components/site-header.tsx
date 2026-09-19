"use client"

import { LogOutIcon, MoonIcon, SunIcon } from "lucide-react"
import { useTheme } from "next-themes"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { LanguageSwitcher } from "@/components/layout/languageSwitcher"
import { useRouter } from "@/lib/i18n/navigation"
import { supabase } from "@/lib/supabase/client"

export function SiteHeader() {
  const t = useTranslations("nav")
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.replace("/login")
  }

  function toggleTheme() {
    setTheme(resolvedTheme === "dark" ? "light" : "dark")
  }

  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 h-4 data-vertical:self-auto"
        />
        <h1 className="text-base font-medium">Sirami</h1>
        <div className="ml-auto flex items-center gap-1">
          <LanguageSwitcher />
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("theme")}
            onClick={toggleTheme}
          >
            {/* CSS-only swap driven by the .dark class next-themes
                toggles on <html> -- avoids a client-only "mounted"
                state just to dodge the server/client render
                mismatch a JS-driven icon choice would otherwise
                need before hydration settles. */}
            <SunIcon className="dark:hidden" />
            <MoonIcon className="hidden dark:block" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("logout")}
            onClick={handleLogout}
          >
            <LogOutIcon />
          </Button>
        </div>
      </div>
    </header>
  )
}
