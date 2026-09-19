"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { setPumpStatus } from "@/lib/api/client"
import { DEVICE_STATUS_QUERY_KEY } from "@/hooks/useDeviceStatus"
import type { DeviceStatus } from "@/types/device"

type MutationContext = {
  previous: DeviceStatus | undefined
}

// Toggles device_status.pump_on through apps/api. Updates the cache
// optimistically for instant feedback; the Supabase Realtime
// subscription in useDeviceStatus reconciles it with the real row
// right after, and onError rolls back if the request fails.
export function useTogglePump() {
  const queryClient = useQueryClient()

  return useMutation<void, Error, boolean, MutationContext>({
    mutationFn: (pumpOn) => setPumpStatus(pumpOn),
    onMutate: async (pumpOn) => {
      await queryClient.cancelQueries({ queryKey: DEVICE_STATUS_QUERY_KEY })
      const previous = queryClient.getQueryData<DeviceStatus>(DEVICE_STATUS_QUERY_KEY)

      if (previous) {
        queryClient.setQueryData<DeviceStatus>(DEVICE_STATUS_QUERY_KEY, {
          ...previous,
          pump_on: pumpOn,
        })
      }

      return { previous }
    },
    onError: (_error, _pumpOn, context) => {
      if (context?.previous) {
        queryClient.setQueryData(DEVICE_STATUS_QUERY_KEY, context.previous)
      }
    },
  })
}
