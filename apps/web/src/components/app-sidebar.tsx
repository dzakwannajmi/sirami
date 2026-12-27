"use client"

import Image from "next/image"
import { useTranslations } from "next-intl"
import { EggIcon, LayoutDashboardIcon, LightbulbIcon, ThermometerIcon, UsersIcon } from "lucide-react"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import { Link } from "@/lib/i18n/navigation"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const t = useTranslations("nav")

  const items = [
    { title: t("dashboard"), url: "/", icon: <LayoutDashboardIcon /> },
    { title: t("leds"), url: "/leds", icon: <LightbulbIcon /> },
    { title: t("climate"), url: "/climate", icon: <ThermometerIcon /> },
    { title: t("incubator"), url: "/incubator", icon: <EggIcon /> },
    { title: t("team"), url: "/team", icon: <UsersIcon /> },
  ]

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="h-auto justify-center px-0 py-3 hover:bg-transparent active:bg-transparent"
              render={<Link href="/" />}
            >
              <Image src="/sirami/logo-light.svg" alt="Sirami" width={263} height={96} className="h-auto w-36 dark:hidden" />
              <Image src="/sirami/logo-dark.svg" alt="Sirami" width={263} height={96} className="hidden h-auto w-36 dark:block" />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={items} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  )
}
