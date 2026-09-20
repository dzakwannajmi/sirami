"use client"

import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { CommandMenu } from "@/components/command-menu"
import { NotificationsMenu } from "@/components/notifications-menu"
import { ThemeToggle } from "@/components/theme-toggle"

// The "Sirami" wordmark, language switcher, and logout all moved into
// the sidebar (see app-sidebar.tsx / nav-user.tsx). Search, theme,
// and notifications stay up here, grouped together on the right per
// Najmi's request (search used to be a wide button on the left).
export function SiteHeader() {
  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 h-4 data-vertical:self-auto"
        />
        <div className="ml-auto flex items-center gap-1">
          <CommandMenu />
          <ThemeToggle />
          <NotificationsMenu />
        </div>
      </div>
    </header>
  )
}
