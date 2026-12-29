# Sirami

An IoT system for monitoring and controlling plant watering. A web dashboard shows live sensor data and controls a drip irrigation pump and a pair of LEDs on an ESP microcontroller.

## Structure

- `apps/web`: Next.js dashboard (frontend)
- `apps/api`: Hono backend. It receives sensor data from the device, hands commands back to it, and serves `apps/web`
- `supabase/migrations`: database schema (SQL, run manually in the Supabase SQL Editor or with `supabase db push`)
- `docs/design-system.md`: design rationale for the dashboard

Both apps share one Supabase database.

## Setup

1. Create a Supabase project (or reuse one), then run every file in `supabase/migrations/` in order (`0001` to `0006`) in the Supabase SQL Editor.
2. Copy `apps/web/.env.example` to `apps/web/.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from Project Settings > API.
3. Copy `apps/api/.env.example` to `apps/api/.env` and fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (also from Project Settings > API). Use the `service_role` key here and never in `apps/web`.
4. Create the dashboard admin account in the Supabase Dashboard under Authentication > Users > Add user (tick "Auto Confirm User"). The email works as the username in the login form.
5. Install dependencies and start both servers in two terminals:

```
npm install
npm run dev --workspace apps/web
npm run dev --workspace apps/api
```

The dashboard runs at `http://localhost:3000` and the API at `http://localhost:3001`. Set `NEXT_PUBLIC_API_URL` in `apps/web/.env.local` to the API address (`http://localhost:3001` for local development).

## API

| Endpoint | Called by | Purpose |
|---|---|---|
| `POST /sensor` | Device | Store a sensor reading |
| `GET /device/command` | Device | Read the pump command (`pump_on`, `mode`, `dry_threshold`) |
| `GET /device/leds` | Device | Read the LED lab state (switches, brightness, effect) |
| `POST /climate` | Device | Save one temperature and humidity reading (`temperature` -40 to 80, `humidity` 0 to 100) |
| `PATCH /control/pump` | Dashboard | Switch the pump on or off |
| `PATCH /control/mode` | Dashboard | Switch the pump between manual and auto, set the dry threshold |
| `PATCH /control/leds` | Dashboard | Change the LED switches, brightness or effect |
| `GET /health` | Anyone | Check that the API can reach Supabase |

`/control/*` requires a Supabase Auth session token, which the dashboard sends automatically after login. Those routes cannot be called without logging in.

The device routes (`/sensor`, `/device/*`, `/climate`) can optionally be locked with a shared secret: set `DEVICE_API_KEY` in `apps/api/.env` and send the same value in the `X-Device-Key` header from the firmware. Leave it empty to accept requests without the header (the default).

A successful poll on `/device/command` or `/device/leds` also counts as a sign of life, so the dashboard shows the device as online even before it sends sensor data.

## Pump

The pump runs in one of two modes, stored in `device_status.mode`:

- `manual`: the on/off button on the dashboard decides.
- `auto`: on every `POST /sensor`, the server compares the latest `soil_moisture` with `device_status.dry_threshold` and switches the pump on when it falls below the threshold.

Pressing the manual button while in auto mode returns the mode to manual. Every pump change is recorded in the `pump_activity` table and shown on the dashboard.

## LED Lab

A separate dashboard page (`/leds`, "LED Lab" in the sidebar) built for a class assignment. It controls two LEDs on the device:

- an on/off switch and a brightness slider (dim to bright) for each LED
- six light effects: alternate blink, sync blink, breathing fade, swing fade, SOS and candle

The state lives in the single-row `led_control` table. The device polls `GET /device/leds` and applies it. When the device has not polled for about 30 seconds, the page shows it as offline and locks the switches, sliders and effect buttons until it is back.

## Climate

A dashboard page (`/climate`, "Climate" in the sidebar) for a board with only a DHT temperature and humidity sensor. It shows the current values, a history chart (1, 6 or 24 hours) and the newest saved readings.

The device posts one reading about once a minute to `POST /climate`. Every reading becomes a row in the `climate_readings` table, so the history stays in Supabase while the device is off. The page marks the device offline when the newest reading is older than three minutes, and keeps showing the last saved values.

This uses its own table rather than `sensor_data`, because `sensor_data` needs all four plant sensors in every row.

## Deploy to Vercel

Sirami runs as two Vercel projects from this repository:

| Project | Root Directory |
|---|---|
| API | `apps/api` |
| Web | `apps/web` |

1. Run all migrations in `supabase/migrations/` in the Supabase SQL Editor, then `notify pgrst, 'reload schema';`. Run new migrations before merging code that needs them.
2. Merge to `main`. Vercel builds both projects.
3. Environment variables, set in each Vercel project (redeploy after changing them):
   - API: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `WEB_ORIGIN` (the exact URL of the Web project, no trailing slash, because CORS allows a single origin), and optionally `DEVICE_API_KEY`
   - Web: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_API_URL` (the URL of the API project)
4. Check `https://<api-url>/health`. It should answer `{"status":"ok","supabase":"connected"}`.

For local development, point `NEXT_PUBLIC_API_URL` at `http://localhost:3001`. A local dashboard cannot call the deployed API because of CORS.
