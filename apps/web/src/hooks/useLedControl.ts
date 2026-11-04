"use client"

import { useEffect, useId } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { supabase } from "@/lib/supabase/client"
import { getLedControl } from "@/lib/supabase/queries"
import type { LedControl } from "@/types/led"

export const LED_CONTROL_QUERY_KEY = ["ledControl"] as const

// Fetches the led_control row through TanStack Query, then keeps it
// current with a Supabase Realtime subscription. Both LED cards call
// this hook, so each instance gets its own channel name via useId()
// (same reason as useDeviceStatus: Supabase returns the same channel
// object for a repeated topic, and a second `.on()` after `.subscribe()`
// throws). The row is replaced wholesale on every event, so a duplicate
// delivery is a harmless redundant write.
export function useLedControl() {
  const queryClient = useQueryClient()
  const instanceId = useId()

  const query = useQuery({
    queryKey: LED_CONTROL_QUERY_KEY,
    queryFn: getLedControl,
  })

  useEffect(() => {
    const channel = supabase
      .channel(`led_control_changes_${instanceId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "led_control" },
        (payload) => {
          queryClient.setQueryData<LedControl>(
            LED_CONTROL_QUERY_KEY,
            payload.new as LedControl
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
