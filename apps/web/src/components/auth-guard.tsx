"use client"

import { useEffect, useState } from "react"
import type { Session } from "@supabase/supabase-js"

import { supabase } from "@/lib/supabase/client"
import { useRouter } from "@/lib/i18n/navigation"

// Client-side route guard for the dashboard. This app has no
// server-side session store (no @supabase/ssr, no middleware cookies
// -- see the "no new dependency without a stated reason" guardrail),
// so access control runs in the browser after mount, reading the
// session Supabase Auth already persists to localStorage. Renders
// nothing while the session is unknown or absent, so a signed-out
// visitor never sees a flash of dashboard content before the
// redirect to /login lands.
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [session, setSession] = useState<Session | null | "loading">(
    "loading"
  )

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (!data.session) {
        router.replace("/login")
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (!nextSession) {
        router.replace("/login")
      }
    })

    return () => {
      subscription.unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (session === "loading" || session === null) {
    return null
  }

  return <>{children}</>
}
