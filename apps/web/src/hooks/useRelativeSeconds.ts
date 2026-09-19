"use client"

import { useEffect, useState } from "react"

// Ticks the number of seconds elapsed since `iso`, re-rendering every
// second so a "last seen" label stays current without the caller
// polling anything itself. setState happens inside the interval
// callback (an external timer notifying of a change), not
// synchronously in the effect body, which is the pattern this
// project's lint rule (react-hooks/set-state-in-effect) allows --
// see the render-time adjustment used instead in
// components/pump-settings-card.tsx for the case where that pattern
// does not fit.
export function useRelativeSeconds(iso: string | null | undefined): number | null {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!iso) return
    const interval = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [iso])

  if (!iso) return null
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000))
}
