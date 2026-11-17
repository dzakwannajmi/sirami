"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { cn } from "cn"
import { LayoutDashboardIcon, LightbulbIcon, LogOutIcon, MoonIcon, SearchIcon, SunIcon, ThermometerIcon, UsersIcon } from "lucide-react"
import { useTheme } from "next-themes"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useRouter } from "@/lib/i18n/navigation"
import { supabase } from "@/lib/supabase/client"

interface CommandItem {
  id: string
  label: string
  icon: React.ReactNode
  onSelect: () => void
}

// Lightweight command palette built directly on @base-ui/react/dialog
// (already a dependency, used by ui/sheet.tsx) instead of pulling in
// cmdk -- this app only ever needs to jump between 2 pages and run 2
// actions, a fuzzy-search library would be solving a problem this
// project doesn't have.
export function CommandMenu() {
  const t = useTranslations("nav")
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setOpen((value) => !value)
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [])

  function close() {
    setOpen(false)
    setQuery("")
  }

  const pages: CommandItem[] = [
    {
      id: "dashboard",
      label: t("dashboard"),
      icon: <LayoutDashboardIcon />,
      onSelect: () => router.push("/"),
    },
    {
      id: "leds",
      label: t("leds"),
      icon: <LightbulbIcon />,
      onSelect: () => router.push("/leds"),
    },
    {
      id: "climate",
      label: t("climate"),
      icon: <ThermometerIcon />,
      onSelect: () => router.push("/climate"),
    },
    {
      id: "team",
      label: t("team"),
      icon: <UsersIcon />,
      onSelect: () => router.push("/team"),
    },
  ]

  const actions: CommandItem[] = [
    {
      id: "toggle-theme",
      label: t("theme"),
      icon: resolvedTheme === "dark" ? <SunIcon /> : <MoonIcon />,
      onSelect: () => setTheme(resolvedTheme === "dark" ? "light" : "dark"),
    },
    {
      id: "logout",
      label: t("logout"),
      icon: <LogOutIcon />,
      onSelect: () => {
        void supabase.auth.signOut().then(() => router.replace("/login"))
      },
    },
  ]

  const normalizedQuery = query.trim().toLowerCase()
  const filteredPages = pages.filter((item) => item.label.toLowerCase().includes(normalizedQuery))
  const filteredActions = actions.filter((item) => item.label.toLowerCase().includes(normalizedQuery))

  function select(item: CommandItem) {
    close()
    item.onSelect()
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger
        render={<Button variant="outline" size="sm" className="gap-2 text-muted-foreground" />}
      >
        <SearchIcon />
        <span className="hidden sm:inline">{t("searchPlaceholder")}</span>
        <kbd className="ml-1 hidden items-center gap-0.5 rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-flex">
          <span>⌘</span>K
        </kbd>
        <span className="sr-only">{t("search")}</span>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/20 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-sm" />
        <DialogPrimitive.Popup className="fixed top-[20%] left-1/2 z-50 w-full max-w-lg -translate-x-1/2 rounded-lg border bg-popover text-popover-foreground shadow-lg transition duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
          <DialogPrimitive.Title className="sr-only">{t("search")}</DialogPrimitive.Title>
          <div className="flex items-center gap-2 border-b px-3">
            <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
            <Input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("searchPlaceholder")}
              className="h-12 border-0 shadow-none focus-visible:ring-0"
            />
          </div>
          <div className="max-h-80 overflow-y-auto p-2">
            {filteredPages.length === 0 && filteredActions.length === 0 ? (
              <p className="p-4 text-center text-sm text-muted-foreground">{t("searchNoResults")}</p>
            ) : (
              <>
                {filteredPages.length > 0 && (
                  <CommandGroup label={t("searchPages")} items={filteredPages} onSelect={select} />
                )}
                {filteredActions.length > 0 && (
                  <CommandGroup label={t("searchActions")} items={filteredActions} onSelect={select} />
                )}
              </>
            )}
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

function CommandGroup({
  label,
  items,
  onSelect,
}: {
  label: string
  items: CommandItem[]
  onSelect: (item: CommandItem) => void
}) {
  return (
    <div className="mb-2 last:mb-0">
      <p className="px-2 py-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {label}
      </p>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onSelect(item)}
          className={cn(
            "flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-sm outline-hidden select-none hover:bg-accent hover:text-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"
          )}
        >
          {item.icon}
          {item.label}
        </button>
      ))}
    </div>
  )
}
