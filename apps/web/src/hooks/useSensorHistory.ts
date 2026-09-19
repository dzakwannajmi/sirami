"use client"

import { useEffect, useId } from "react"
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
//
// More than one component can call this hook with the same `hours` at
// once (e.g. the history chart and the history table both defaulting to
// 24h). Supabase returns the SAME channel object for a repeated topic
// name, so a second `.on()` call on an already-subscribed channel throws
// ("cannot add postgres_changes callbacks ... after subscribe()"). Each
// hook instance gets its own channel name via useId() to avoid that, and
// the insert handler dedupes by row id since two independent channels
// both receiving the same INSERT would otherwise double-append it into
// the query cache entry they share.
export function useSensorHistory(hours: number) {
  const queryClient = useQueryClient()
  const queryKey = sensorHistoryQueryKey(hours)
  const instanceId = useId()

  const query = useQuery({
    queryKey,
    queryFn: () => getSensorHistory(hours),
  })

  useEffect(() => {
    const channel = supabase
      .channel(`sensor_data_history_${hours}_${instanceId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "sensor_data" },
        (payload) => {
          queryClient.setQueryData<SensorReading[]>(queryKey, (current) => {
            const reading = payload.new as SensorReading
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
