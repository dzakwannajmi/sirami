"use client"

import { useEffect, useId } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { supabase } from "@/lib/supabase/client"
import { getIncubator } from "@/lib/supabase/queries"
import type { Incubator } from "@/types/incubator"

export const INCUBATOR_QUERY_KEY = ["incubator"] as const

// Same shape as useLedControl: fetch once, then follow Realtime updates.
export function useIncubator() {
  const queryClient = useQueryClient()
  const instanceId = useId()

  const query = useQuery({
    queryKey: INCUBATOR_QUERY_KEY,
    queryFn: getIncubator,
  })

  useEffect(() => {
    const channel = supabase
      .channel(`incubator_changes_${instanceId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "incubator" },
        (payload) => {
          queryClient.setQueryData<Incubator>(
            INCUBATOR_QUERY_KEY,
            payload.new as Incubator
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
