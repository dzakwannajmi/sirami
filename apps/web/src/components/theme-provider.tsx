"use client"

import { ThemeProvider as NextThemesProvider } from "next-themes"

// Thin wrapper so the provider itself stays a client component while
// the layout that renders it can stay a server component. next-themes
// was already a dependency (see components/ui/sonner.tsx, which reads
// useTheme() for toast styling) but had no provider mounted anywhere
// -- dark mode never actually worked, sonner just always saw the
// "system" fallback.
export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>
}
