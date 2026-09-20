"use client"

import { useParams } from "next/navigation"
import { LogOutIcon, MoreVerticalIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useSupabaseUser } from "@/hooks/useSupabaseUser"
import { locales, type Locale } from "@/lib/i18n/config"
import { usePathname, useRouter } from "@/lib/i18n/navigation"
import { supabase } from "@/lib/supabase/client"

function initialsFor(email: string | null | undefined): string {
  if (!email) return "?"
  return email.slice(0, 2).toUpperCase()
}

// Real logout, wired to the actual Supabase Auth session via
// useSupabaseUser -- this app has exactly one admin account, so the
// dropdown intentionally has just language + "Log out" and no
// Account/Billing/Notifications items like the shadcn dashboard-01
// block this was modeled on: those settings pages don't exist here.
//
// Language switching lives here now instead of a separate sidebar
// row (per Najmi's request), as a plain radio group -- no need for
// LanguageSwitcher's Combobox popup nested inside this dropdown's own
// popup, when there are only ever a couple of locales to pick from.
export function NavUser() {
  const t = useTranslations("nav")
  const tLang = useTranslations("languageSwitcher")
  const router = useRouter()
  const pathname = usePathname()
  const params = useParams()
  const activeLocale = params.locale as Locale
  const user = useSupabaseUser()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.replace("/login")
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <SidebarMenuButton
            size="lg"
            className="data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground"
            render={<DropdownMenuTrigger />}
          >
            <Avatar size="sm">
              <AvatarFallback>{initialsFor(user?.email)}</AvatarFallback>
            </Avatar>
            <span className="truncate text-sm">{user?.email ?? "..."}</span>
            <MoreVerticalIcon className="ml-auto size-4 text-muted-foreground" />
          </SidebarMenuButton>
          <DropdownMenuContent align="end" side="top" className="min-w-56">
            <DropdownMenuRadioGroup
              value={activeLocale}
              onValueChange={(value) => router.replace(pathname, { locale: value as Locale })}
            >
              <DropdownMenuLabel>{tLang("label")}</DropdownMenuLabel>
              {locales.map((locale) => (
                <DropdownMenuRadioItem key={locale} value={locale}>
                  {tLang(locale)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={handleLogout}>
              <LogOutIcon />
              {t("logout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
