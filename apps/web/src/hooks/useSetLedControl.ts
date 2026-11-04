"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { setLedControl } from "@/lib/api/client"
import { LED_CONTROL_QUERY_KEY } from "@/hooks/useLedControl"
import type { LedControl, LedControlPatch } from "@/types/led"

type MutationContext = { previous: LedControl | undefined }

// Sends a partial led_control update through apps/api. Mirrors
// useTogglePump's optimistic-update shape: instant feedback, reconciled
// by the Realtime subscription in useLedControl, rolled back on error.
export function useSetLedControl() {
  const queryClient = useQueryClient()

  return useMutation<void, Error, LedControlPatch, MutationContext>({
    mutationFn: (patch) => setLedControl(patch),
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: LED_CONTROL_QUERY_KEY })
      const previous = queryClient.getQueryData<LedControl>(LED_CONTROL_QUERY_KEY)

      if (previous) {
        queryClient.setQueryData<LedControl>(LED_CONTROL_QUERY_KEY, {
          ...previous,
          ...patch,
        })
      }

      return { previous }
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) {
        queryClient.setQueryData(LED_CONTROL_QUERY_KEY, context.previous)
      }
    },
  })
}
