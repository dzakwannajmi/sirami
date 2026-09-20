"use client"

import { MoonIcon, SunIcon } from "lucide-react"
import { useTheme } from "next-themes"
import { useTranslations } from "next-intl"

import { LanguageSwitcher } from "@/components/layout/languageSwitcher"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

// All app-wide settings now live in the sidebar instead of the top
// bar, per Najmi's request to keep the top bar clean. This app has
// no dedicated settings page, so theme + language are the only real
// settings to surface here.
export function NavSettings() {
  const t = useTranslations("nav")
  const { resolvedTheme, setTheme } = useTheme()

  function toggleTheme() {
    setTheme(resolvedTheme === "dark" ? "light" : "dark")
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton onClick={toggleTheme}>
          <SunIcon className="dark:hidden" />
          <MoonIcon className="hidden dark:block" />
          <span>{t("theme")}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <LanguageSwitcher triggerClassName="w-full justify-between" />
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
