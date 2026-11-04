// Optional shared-secret check for endpoints called by firmware.
// Unlike /control/* (a Supabase Auth session), the caller here is
// firmware, not a logged-in browser, so it needs a different
// mechanism (see docs/progress/project-status.md for why this is
// opt-in rather than always-on): set DEVICE_API_KEY in apps/api/.env
// and have the device send it as the X-Device-Key header to require
// it. Left unset (the default), this check is skipped entirely so
// existing firmware keeps working unchanged.
export function isDeviceKeyValid(providedKey: string | undefined): boolean {
  const expectedKey = process.env.DEVICE_API_KEY;
  if (!expectedKey) {
    return true;
  }
  return providedKey === expectedKey;
}
