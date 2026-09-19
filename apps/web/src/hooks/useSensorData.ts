"use client"

import { useEffect, useId } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { supabase } from "@/lib/supabase/client"
import { getLatestSensorReading } from "@/lib/supabase/queries"
import type { SensorReading } from "@/types/sensor"

const SENSOR_DATA_QUERY_KEY = ["sensorData", "latest"] as const

// Fetches the latest sensor reading through TanStack Query, then keeps it
// current with a Supabase Realtime subscription, no manual refresh needed.
//
// Only SectionCards calls this today, but useDeviceStatus (same
// pattern) broke the moment a second component started calling it --
// Supabase returns the SAME channel object for a repeated topic name,
// so a second `.on()` call on an already-`.subscribe()`d channel
// throws. Using useId() here too, even with one caller right now,
// keeps that bug from recurring the next time this hook gets a second
// consumer.
export function useSensorData() {
  const queryClient = useQueryClient()
  const instanceId = useId()

  const query = useQuery({
    queryKey: SENSOR_DATA_QUERY_KEY,
    queryFn: getLatestSensorReading,
  })

  useEffect(() => {
    const channel = supabase
      .channel(`sensor_data_changes_${instanceId}`)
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
  }, [queryClient, instanceId])

  return query
}
