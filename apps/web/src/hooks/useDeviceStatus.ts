"use client"

import { useEffect, useId } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { supabase } from "@/lib/supabase/client"
import { getDeviceStatus } from "@/lib/supabase/queries"
import type { DeviceStatus } from "@/types/device"

export const DEVICE_STATUS_QUERY_KEY = ["deviceStatus"] as const

// Fetches device_status through TanStack Query, then keeps it current
// with a Supabase Realtime subscription, no manual refresh needed.
//
// More than one component now calls this hook at once (SectionCards
// and PumpSettingsCard both read device_status). Supabase returns the
// SAME channel object for a repeated topic name, so a second `.on()`
// call on an already-`.subscribe()`d channel throws -- the same bug
// useSensorHistory had (see its comment for the full explanation).
// Each hook instance gets its own channel name via useId() to avoid
// it. No dedupe needed here unlike useSensorHistory's insert handler:
// this replaces the single device_status row wholesale on every
// event, so a duplicate delivery is just a harmless redundant write
// of the same value, not an appended duplicate row.
export function useDeviceStatus() {
  const queryClient = useQueryClient()
  const instanceId = useId()

  const query = useQuery({
    queryKey: DEVICE_STATUS_QUERY_KEY,
    queryFn: getDeviceStatus,
  })

  useEffect(() => {
    const channel = supabase
      .channel(`device_status_changes_${instanceId}`)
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
  }, [queryClient, instanceId])

  return query
}
