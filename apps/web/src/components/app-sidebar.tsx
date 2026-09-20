"use client"

import Image from "next/image"
import { useTranslations } from "next-intl"
import { LayoutDashboardIcon, UsersIcon } from "lucide-react"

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
              className="h-auto justify-center px-0 py-3"
              render={<Link href="/" />}
            >
              <Image
                src="/sirami/logo-light.svg"
                alt="Sirami"
                width={263}
                height={96}
                className="h-auto w-full dark:hidden"
              />
              <Image
                src="/sirami/logo-dark.svg"
                alt="Sirami"
                width={263}
                height={96}
                className="hidden h-auto w-full dark:block"
              />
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
