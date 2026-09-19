"use client"

import { useEffect, useId } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { supabase } from "@/lib/supabase/client"
import { getPumpActivity } from "@/lib/supabase/queries"
import type { PumpActivity } from "@/types/pumpActivity"

const PUMP_ACTIVITY_LIMIT = 20
export const PUMP_ACTIVITY_QUERY_KEY = ["pumpActivity"] as const

// Fetches the latest pump_activity rows through TanStack Query, then
// keeps the list current with a Supabase Realtime subscription --
// same pattern as useSensorHistory, but a flat capped list instead of
// a time-range query, since this is a supplementary log rather than a
// primary chart/table data source.
//
// Only PumpActivityLog calls this today; uses useId() for the
// channel name anyway (see useDeviceStatus's comment) so a second
// caller later does not repeat the same crash that hook already hit
// once this session.
export function usePumpActivity() {
  const queryClient = useQueryClient()
  const instanceId = useId()

  const query = useQuery({
    queryKey: PUMP_ACTIVITY_QUERY_KEY,
    queryFn: () => getPumpActivity(PUMP_ACTIVITY_LIMIT),
  })

  useEffect(() => {
    const channel = supabase
      .channel(`pump_activity_changes_${instanceId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "pump_activity" },
        (payload) => {
          queryClient.setQueryData<PumpActivity[]>(PUMP_ACTIVITY_QUERY_KEY, (current) => {
            const row = payload.new as PumpActivity
            const next = current ? [row, ...current] : [row]
            return next.slice(0, PUMP_ACTIVITY_LIMIT)
          })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [queryClient, instanceId])

  return query
}
