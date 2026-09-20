"use client"

import { LogOutIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useSupabaseUser } from "@/hooks/useSupabaseUser"
import { useRouter } from "@/lib/i18n/navigation"
import { supabase } from "@/lib/supabase/client"

function initialsFor(email: string | null | undefined): string {
  if (!email) return "?"
  return email.slice(0, 2).toUpperCase()
}

// Real logout, wired to the actual Supabase Auth session via
// useSupabaseUser -- this app has exactly one admin account, so the
// dropdown intentionally has just "Log out" and no Account/Billing/
// Notifications items like the shadcn dashboard-01 block this was
// modeled on: those settings pages don't exist here.
export function NavUser() {
  const t = useTranslations("nav")
  const router = useRouter()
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
          </SidebarMenuButton>
          <DropdownMenuContent align="end" side="top" className="min-w-56">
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
