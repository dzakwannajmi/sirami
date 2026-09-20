"use client"

import { useEffect, useState } from "react"
import type { User } from "@supabase/supabase-js"

import { supabase } from "@/lib/supabase/client"

// Current Supabase Auth user, kept in sync with auth state changes
// (login/logout) so NavUser can show the real logged-in admin email
// instead of a placeholder. Single-admin dashboard, so there is
// exactly one possible user -- this is not a multi-user profile
// system, just a thin read of the session already established by
// AuthGuard.
export function useSupabaseUser(): User | null {
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user))

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [])

  return user
}
