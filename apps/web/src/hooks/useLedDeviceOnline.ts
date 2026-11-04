"use client"

import { useRelativeSeconds } from "@/hooks/useRelativeSeconds"

// The board polls every second, and apps/api refreshes
// led_control.last_seen_at at most every 10 seconds (see
// LED_PRESENCE_INTERVAL_MS in apps/api/src/routes/device.ts). Three
// refreshes in a row missing means the board lost power or WiFi.
const OFFLINE_AFTER_SECONDS = 30

// True while the device has polled recently. device_status.is_online
// cannot be used for this: nothing ever sets it back to false. Never
// seen (null) counts as offline, so the LED controls stay locked until
// the board has really connected at least once.
export function useLedDeviceOnline(lastSeenAt: string | null | undefined): boolean {
  const secondsSinceSeen = useRelativeSeconds(lastSeenAt)
  return secondsSinceSeen !== null && secondsSinceSeen <= OFFLINE_AFTER_SECONDS
}
