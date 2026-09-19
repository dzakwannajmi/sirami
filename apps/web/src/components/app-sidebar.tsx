"use client"

import { useTranslations } from "next-intl"
import { CpuIcon, LayoutDashboardIcon, SproutIcon, UsersIcon } from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { Link } from "@/lib/i18n/navigation"
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const t = useTranslations("nav")

  const items = [
    {
      title: t("dashboard"),
      url: "/",
      icon: <LayoutDashboardIcon />,
    },
    {
      title: t("simulation"),
      url: "/simulasi",
      icon: <CpuIcon />,
    },
    {
      title: t("team"),
      url: "/team",
      icon: <UsersIcon />,
    },
  ]

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5!"
              render={<Link href="/" />}
            >
              <SproutIcon className="size-5!" />
              <span className="text-base font-semibold">Sirami</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={items} />
      </SidebarContent>
    </Sidebar>
  )
}
