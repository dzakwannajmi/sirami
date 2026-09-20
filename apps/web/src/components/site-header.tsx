"use client"

import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { CommandMenu } from "@/components/command-menu"
import { NotificationsMenu } from "@/components/notifications-menu"

// The "Sirami" wordmark and every top bar control (theme, language,
// logout) moved into the sidebar (see app-sidebar.tsx / nav-settings.tsx
// / nav-user.tsx) per Najmi's request to keep this bar to just the
// sidebar toggle plus search and alerts.
export function SiteHeader() {
  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 h-4 data-vertical:self-auto"
        />
        <CommandMenu />
        <div className="ml-auto flex items-center gap-1">
          <NotificationsMenu />
        </div>
      </div>
    </header>
  )
}
