"use client"

import { useEffect } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { supabase } from "@/lib/supabase/client"
import { getLatestSensorReading } from "@/lib/supabase/queries"
import type { SensorReading } from "@/types/sensor"

const SENSOR_DATA_QUERY_KEY = ["sensorData", "latest"] as const

// Fetches the latest sensor reading through TanStack Query, then keeps it
// current with a Supabase Realtime subscription, no manual refresh needed.
export function useSensorData() {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: SENSOR_DATA_QUERY_KEY,
    queryFn: getLatestSensorReading,
  })

  useEffect(() => {
    const channel = supabase
      .channel("sensor_data_changes")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "sensor_data" },
        (payload) => {
          queryClient.setQueryData<SensorReading>(
            SENSOR_DATA_QUERY_KEY,
            payload.new as SensorReading
          )
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [queryClient])

  return query
}
