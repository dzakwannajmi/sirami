"use client"

import { useEffect, useId } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { supabase } from "@/lib/supabase/client"
import { getClimateHistory } from "@/lib/supabase/queries"
import type { ClimateReading } from "@/types/climate"

export function climateHistoryQueryKey(hours: number) {
  return ["climate", "history", hours] as const
}

// Climate readings from the last `hours` hours through TanStack Query, with
// new rows appended as they arrive through Supabase Realtime. Same shape as
// useSensorHistory: one unique channel name per hook instance, and the insert
// handler dedupes by row id because two channels can deliver the same INSERT
// into a shared cache entry.
export function useClimateHistory(hours: number) {
  const queryClient = useQueryClient()
  const queryKey = climateHistoryQueryKey(hours)
  const instanceId = useId()

  const query = useQuery({
    queryKey,
    queryFn: () => getClimateHistory(hours),
  })

  useEffect(() => {
    const channel = supabase
      .channel(`climate_history_${hours}_${instanceId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "climate_readings" },
        (payload) => {
          queryClient.setQueryData<ClimateReading[]>(queryKey, (current) => {
            const reading = payload.new as ClimateReading
            if (current?.some((row) => row.id === reading.id)) {
              return current
            }
            return current ? [...current, reading] : [reading]
          })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryClient, hours, instanceId])

  return query
}
