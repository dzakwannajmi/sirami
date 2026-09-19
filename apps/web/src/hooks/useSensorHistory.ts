"use client"

import { useEffect } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { supabase } from "@/lib/supabase/client"
import { getSensorHistory } from "@/lib/supabase/queries"
import type { SensorReading } from "@/types/sensor"

export function sensorHistoryQueryKey(hours: number) {
  return ["sensorData", "history", hours] as const
}

// Fetches sensor_data readings from the last `hours` hours through
// TanStack Query, then appends new readings as they arrive through
// Supabase Realtime, no manual refresh needed. Changing `hours` triggers
// a fresh fetch for the new range (each range is its own query key/cache
// entry, so switching back and forth doesn't lose earlier data).
export function useSensorHistory(hours: number) {
  const queryClient = useQueryClient()
  const queryKey = sensorHistoryQueryKey(hours)

  const query = useQuery({
    queryKey,
    queryFn: () => getSensorHistory(hours),
  })

  useEffect(() => {
    const channel = supabase
      .channel(`sensor_data_history_${hours}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "sensor_data" },
        (payload) => {
          queryClient.setQueryData<SensorReading[]>(queryKey, (current) => {
            const reading = payload.new as SensorReading
            return current ? [...current, reading] : [reading]
          })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryClient, hours])

  return query
}
