"use client"

import { useEffect } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { supabase } from "@/lib/supabase/client"
import { getDeviceStatus } from "@/lib/supabase/queries"
import type { DeviceStatus } from "@/types/device"

export const DEVICE_STATUS_QUERY_KEY = ["deviceStatus"] as const

// Fetches device_status through TanStack Query, then keeps it current
// with a Supabase Realtime subscription, no manual refresh needed.
export function useDeviceStatus() {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: DEVICE_STATUS_QUERY_KEY,
    queryFn: getDeviceStatus,
  })

  useEffect(() => {
    const channel = supabase
      .channel("device_status_changes")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "device_status" },
        (payload) => {
          queryClient.setQueryData<DeviceStatus>(
            DEVICE_STATUS_QUERY_KEY,
            payload.new as DeviceStatus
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
