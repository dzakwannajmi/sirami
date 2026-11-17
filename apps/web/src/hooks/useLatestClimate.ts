"use client"

import { useEffect, useId } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { supabase } from "@/lib/supabase/client"
import { getLatestClimateReading } from "@/lib/supabase/queries"
import type { ClimateReading } from "@/types/climate"

export const LATEST_CLIMATE_QUERY_KEY = ["climate", "latest"] as const

// The newest saved climate reading, kept current by a Supabase Realtime
// subscription. Each hook instance gets its own channel name via useId()
// (same reason as useDeviceStatus: a repeated topic name returns the same
// channel object, and a second `.on()` after `.subscribe()` throws).
export function useLatestClimate() {
  const queryClient = useQueryClient()
  const instanceId = useId()

  const query = useQuery({
    queryKey: LATEST_CLIMATE_QUERY_KEY,
    queryFn: getLatestClimateReading,
  })

  useEffect(() => {
    const channel = supabase
      .channel(`climate_latest_${instanceId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "climate_readings" },
        (payload) => {
          queryClient.setQueryData<ClimateReading>(
            LATEST_CLIMATE_QUERY_KEY,
            payload.new as ClimateReading
          )
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [queryClient, instanceId])

  return query
}
