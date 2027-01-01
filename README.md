<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/sirami/logo-dark.svg">
    <img src="apps/web/public/sirami/logo-light.svg" alt="Sirami" width="260">
  </picture>
</p>

# Sirami

An IoT system for monitoring and controlling plant watering. A web dashboard shows live sensor data and controls a drip irrigation pump driven by an ESP8266.

## Structure

- `apps/web`: Next.js dashboard (frontend)
- `apps/api`: Hono backend. It receives sensor data from the device, hands commands back to it, and serves `apps/web`
- `supabase/migrations`: database schema (SQL, run manually in the Supabase SQL Editor or with `supabase db push`)

Both apps share one Supabase database.

The ESP8266 firmware is in its own repository: [sirami-esp](https://github.com/dzakwannajmi/sirami-esp).

## Setup

1. Create a Supabase project (or reuse one), then run `supabase/migrations/0001_init_schema.sql` in the Supabase SQL Editor.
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
| `POST /device/valve` | Device | Report a pump change the board made itself |
| `PATCH /control/pump` | Dashboard | Switch the pump on or off |
| `PATCH /control/mode` | Dashboard | Switch the pump between manual and auto, set the dry threshold |
| `GET /health` | Anyone | Check that the API can reach Supabase |

`/control/*` requires a Supabase Auth session token, which the dashboard sends automatically after login. Those routes cannot be called without logging in.

The device routes (`/sensor`, `/device/*`) can optionally be locked with a shared secret: set `DEVICE_API_KEY` in `apps/api/.env` and send the same value in the `X-Device-Key` header from the firmware. Leave it empty to accept requests without the header (the default).

A successful poll on `/device/command` also counts as a sign of life, so the dashboard shows the device as online even before it sends sensor data.

## Pump

The pump runs in one of two modes, stored in `device_status.mode`:

- `manual`: the on/off button on the dashboard decides.
- `auto`: on every `POST /sensor`, the server compares the latest `soil_moisture` with `device_status.dry_threshold` and switches the pump on when it falls below the threshold.

Pressing the manual button while in auto mode returns the mode to manual. Every pump change is recorded in the `pump_activity` table and shown on the dashboard.

## Wiring

![Smart Garden wiring diagram](docs/wiring.png)

[Open the interactive diagram in Cirkit Designer](https://app.cirkitdesigner.com/project/320756cb-9b47-42ff-bfd8-114e25ccd04e)

| Part | Connection |
|---|---|
| DHT11 | VCC to 3V, DATA to D5, GND to G |
| Soil moisture module | AO to A0, VCC to D7, GND to G |
| 16x2 I2C LCD | SDA to D2, SCL to D1, GND to G, VCC to the relay VCC (DC+) terminal |
| 2-channel relay | VCC (DC+) to VU, GND (DC-) to G, IN2 to D6, jumper on high trigger |
| Pump circuit | Battery + to COM2, NO2 to pump +, pump - to battery - (4x AA, not connected to the board) |

## Device workflow

The Smart Garden board is a NodeMCU ESP8266 with a soil moisture probe (A0, powered from D7), a DHT11 (D5), a 16x2 I2C LCD (D2, D1) and a relay that switches the drip pump (D6). The pump has its own battery supply.

```mermaid
flowchart TD
    A([Power on]) --> B[Start pump off, LCD, WiFi]
    B --> C[Read soil every 2 s, read DHT11, update LCD]
    C --> D[Poll GET /device/command every 3 s]
    D --> E{Server heard from in the last 30 s<br/>and mode is manual?}
    E -- Yes --> F[Pump follows the dashboard button<br/>no time limit]
    E -- No --> G{Soil sensor fault?}
    G -- Yes --> H[Pump off]
    G -- No --> I{Soil below start threshold?}
    I -- Yes --> J[Pump on until 60% or 20 s,<br/>then let the water soak for 60 s]
    I -- No --> K[Keep the current state]
    F --> L[POST /sensor every 5 s<br/>soil sent as null during a sensor fault]
    H --> L
    J --> L
    K --> L
    L --> C
```

The start threshold is the dashboard's dry threshold, limited to 10-55%. Without a connection the board uses 35%. After a run that hits 20 seconds, automatic watering waits 60 seconds before it can start again.

## Database

The tables have no foreign keys. The dotted lines show which data drives which.

```mermaid
erDiagram
    sensor_data {
        bigint id PK
        numeric soil_moisture
        numeric temperature
        numeric air_humidity
        numeric light_level "optional, not sent by this board"
        timestamptz recorded_at
    }
    device_status {
        smallint id PK "always 1"
        boolean is_online
        boolean pump_on
        text mode "manual or auto"
        numeric dry_threshold
        timestamptz last_seen_at
        timestamptz updated_at
    }
    pump_activity {
        bigint id PK
        boolean pump_on
        text source "manual or auto"
        timestamptz changed_at
    }
    device_status ||..o{ pump_activity : "pump changes are logged"
    device_status ||..o{ sensor_data : "same board reports"
```

## Deploy to Vercel

Sirami runs as two Vercel projects from this repository:

| Project | Root Directory |
|---|---|
| API | `apps/api` |
| Web | `apps/web` |

1. On a new project, run `supabase/migrations/0001_init_schema.sql` in the Supabase SQL Editor. Run later migrations before merging code that needs them.
2. Merge to `main`. Vercel builds both projects.
3. Environment variables, set in each Vercel project (redeploy after changing them):
   - API: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `WEB_ORIGIN` (the exact URL of the Web project, no trailing slash, because CORS allows a single origin), and optionally `DEVICE_API_KEY`
   - Web: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_API_URL` (the URL of the API project)
4. Check `https://<api-url>/health`. It should answer `{"status":"ok","supabase":"connected"}`.

For local development, point `NEXT_PUBLIC_API_URL` at `http://localhost:3001`. A local dashboard cannot call the deployed API because of CORS.
