"use client"

import { useParams } from "next/navigation"
import { LanguagesIcon, LogOutIcon, MoreVerticalIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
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
  useSidebar,
} from "@/components/ui/sidebar"
import { useSupabaseUser } from "@/hooks/useSupabaseUser"
import { locales, type Locale } from "@/lib/i18n/config"
import { usePathname, useRouter } from "@/lib/i18n/navigation"
import { supabase } from "@/lib/supabase/client"

function initialsFor(email: string | null | undefined): string {
  if (!email) return "?"
  return email.slice(0, 2).toUpperCase()
}

// This app has no separate "display name" field (Supabase Auth only
// gives an email for the single admin account) -- derived from the
// email's local part instead of fabricating a fake name, so the
// two-line name/email layout still shows something real.
function displayNameFor(email: string | null | undefined): string {
  if (!email) return "Admin"
  const localPart = email.split("@")[0] ?? "Admin"
  return localPart.charAt(0).toUpperCase() + localPart.slice(1)
}

// Flag glyphs are purely decorative markers next to each language
// option -- not user-facing strings, so no i18n key needed for them.
const LOCALE_FLAG: Record<Locale, string> = {
  id: "\u{1F1EE}\u{1F1E9}",
  en: "\u{1F1EC}\u{1F1E7}",
}

// Real logout, wired to the actual Supabase Auth session via
// useSupabaseUser. Modeled directly on shadcn's dashboard-01 NavUser
// block (https://ui.shadcn.com/blocks#dashboard-01): square avatar
// (rounded-lg, not circular), two-line name/email in both the trigger
// row and a repeated profile header at the top of the dropdown, and
// the dropdown opening to the side on desktop / bottom on mobile.
// This app has exactly one admin account and no Account/Billing/
// Notifications pages, so the dropdown's action items are language +
// "Log out" instead of the reference's Account/Billing/Notifications
// -- kept honest to what actually exists here, not a blind copy.
export function NavUser() {
  const t = useTranslations("nav")
  const tLang = useTranslations("languageSwitcher")
  const router = useRouter()
  const pathname = usePathname()
  const params = useParams()
  const activeLocale = params.locale as Locale
  const user = useSupabaseUser()
  const { isMobile } = useSidebar()

  async function handleLogout() {
    await supabase.auth.signOut()
    router.replace("/login")
  }

  const name = displayNameFor(user?.email)
  const email = user?.email ?? "..."

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <SidebarMenuButton
            size="lg"
            className="data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground"
            render={<DropdownMenuTrigger />}
          >
            <Avatar className="rounded-lg">
              <AvatarImage src="/sirami/logo.svg" alt="Sirami" className="object-contain p-1.5" />
              <AvatarFallback className="rounded-lg">{initialsFor(user?.email)}</AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{name}</span>
              <span className="truncate text-xs text-muted-foreground">{email}</span>
            </div>
            <MoreVerticalIcon className="ml-auto size-4 text-muted-foreground" />
          </SidebarMenuButton>
          <DropdownMenuContent
            className="min-w-56"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <Avatar className="rounded-lg">
                    <AvatarImage src="/sirami/logo.svg" alt="Sirami" className="object-contain p-1.5" />
                    <AvatarFallback className="rounded-lg">{initialsFor(user?.email)}</AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{name}</span>
                    <span className="truncate text-xs text-muted-foreground">{email}</span>
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup
              value={activeLocale}
              onValueChange={(value) => router.replace(pathname, { locale: value as Locale })}
            >
              <DropdownMenuLabel className="flex items-center gap-1.5">
                <LanguagesIcon className="size-3.5" />
                {tLang("label")}
              </DropdownMenuLabel>
              {locales.map((locale) => (
                <DropdownMenuRadioItem key={locale} value={locale}>
                  <span aria-hidden="true">{LOCALE_FLAG[locale]}</span>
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
