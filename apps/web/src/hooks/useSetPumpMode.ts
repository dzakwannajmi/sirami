"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { setPumpMode } from "@/lib/api/client"
import { DEVICE_STATUS_QUERY_KEY } from "@/hooks/useDeviceStatus"
import type { DeviceStatus, PumpMode } from "@/types/device"

type Input = { mode: PumpMode; dryThreshold?: number }
type MutationContext = { previous: DeviceStatus | undefined }

// Switches device_status.mode between "auto" and "manual", optionally
// updating dry_threshold in the same call. Mirrors useTogglePump's
// optimistic-update shape: instant feedback, then reconciled by the
// Supabase Realtime subscription in useDeviceStatus.
export function useSetPumpMode() {
  const queryClient = useQueryClient()

  return useMutation<void, Error, Input, MutationContext>({
    mutationFn: ({ mode, dryThreshold }) => setPumpMode(mode, dryThreshold),
    onMutate: async ({ mode, dryThreshold }) => {
      await queryClient.cancelQueries({ queryKey: DEVICE_STATUS_QUERY_KEY })
      const previous = queryClient.getQueryData<DeviceStatus>(DEVICE_STATUS_QUERY_KEY)

      if (previous) {
        queryClient.setQueryData<DeviceStatus>(DEVICE_STATUS_QUERY_KEY, {
          ...previous,
          mode,
          dry_threshold: dryThreshold ?? previous.dry_threshold,
        })
      }

      return { previous }
    },
    onError: (_error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(DEVICE_STATUS_QUERY_KEY, context.previous)
      }
    },
  })
}
