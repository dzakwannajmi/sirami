# Sirami — Progress Status

Last updated: September 19, 2026 · Terakhir diperbarui: 19 September 2026

---

# BAGIAN 1: BAHASA INDONESIA

## Fase Saat Ini

**Fase 1 (Setup) selesai**, sesuai Definisi Selesai di `CLAUDE.md`: `sensor_data` dan `device_status` bisa diisi dan dibaca lewat Supabase client. Diverifikasi lewat `GET /health` (baca) dan `POST /sensor` (tulis) di `apps/api`, keduanya sukses.

## Yang Sudah Dikerjakan

- Skema tabel `sensor_data` dan `device_status` di `supabase/migrations/0001_init_schema.sql`. Single-device (tanpa kolom `device_id`, sesuai non-goal multi-tenant). RLS aktif, read-only publik, tulis cuma lewat service role key.
- Supabase client: `apps/api/src/lib/supabase/client.ts` (service role, bypass RLS), `apps/web/src/lib/supabase/client.ts` (anon/publishable key, read-only).
- `apps/api`: `POST /sensor` (ingest data ESP32, insert ke `sensor_data`, tandai device online), `GET /health` (bukti koneksi Supabase jalan).
- `apps/web`: `getLatestSensorReading` dan `getDeviceStatus` di `lib/supabase/queries.ts`. Belum dipasang ke komponen dashboard, itu bagian Fase 2.
- Rapikan struktur Next.js: isi shadcn block `dashboard-01`/`login-03` dipindah ke route group resmi `(dashboard)`/`(auth)` sesuai `CLAUDE.md`, hapus duplikat route lama dan Next.js API route kosong (peninggalan sebelum `apps/api` ada), rename package `apps/web` dari `sirami` jadi `sirami-web` biar konsisten dengan `sirami-api`.
- Perbaiki `apps/web/.env.local`: sebelumnya `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` tertukar isi (secret key sempat nyasar ke variabel `NEXT_PUBLIC_*` yang ter-bundle ke browser). Sudah dibetulkan.
- Perbaiki bug di `apps/api`: env variable dari `.env` tidak pernah termuat karena Hono/Node polos tidak otomatis membaca file `.env` (beda dari Next.js). Ditambahkan `apps/api/src/loadEnv.ts`, dipanggil sebagai import pertama di `index.ts`.

## Insiden Git

Riwayat commit lama (4 commit) hilang lewat proses re-init lokal (GitKraken) yang dilakukan Najmi sendiri, bertepatan dengan sesi kerja ini. Repo GitHub (`dzakwannajmi/sirami`) belum pernah di-push jadi tidak ada salinan untuk dipulihkan. File kerja di disk tidak terpengaruh, cuma riwayat commit yang hilang. Kondisi proyek dicatat ulang lewat commit baru di feature branch, bukan langsung ke `main`, sesuai Bagian 5 `CLAUDE.md`.

## Belum Selesai / Perlu Tindakan Najmi

- Push feature branch yang ada dan buka PR (dari sesi kerja ini tidak ada akses kredensial GitHub).
- Dua error TypeScript pra-existing di `apps/web`, ditemukan pas verifikasi, di luar scope kerja Fase 1.
- `apps/api/.env` sudah terisi kredensial asli, tidak ter-commit (gitignored, sudah benar).

## Keputusan Arsitektur yang Sudah Disepakati

- `apps/api` pakai `SUPABASE_SERVICE_ROLE_KEY` untuk semua operasi tulis (bypass RLS). `apps/web` cuma pakai anon/publishable key, read-only.
- Skema single-device, tanpa `device_id`.
- Struktur route Next.js ikut persis `(dashboard)`/`(auth)` seperti didefinisikan `CLAUDE.md` Bagian 4.

---

# PART 2: ENGLISH

## Current Phase

**Phase 1 (Setup) is done**, meeting the Definition of Done in `CLAUDE.md`: `sensor_data` and `device_status` can be written to and read through the Supabase client. Verified through `GET /health` (read) and `POST /sensor` (write) on `apps/api`, both succeeded.

## What's Been Done

- `sensor_data` and `device_status` schema in `supabase/migrations/0001_init_schema.sql`. Single-device (no `device_id` column, matching the non-goal against multi-tenancy). RLS enabled, public read-only, writes only through the service role key.
- Supabase clients: `apps/api/src/lib/supabase/client.ts` (service role, bypasses RLS), `apps/web/src/lib/supabase/client.ts` (anon/publishable key, read-only).
- `apps/api`: `POST /sensor` (ingests ESP32 data, inserts into `sensor_data`, marks the device online), `GET /health` (live proof the Supabase connection works).
- `apps/web`: `getLatestSensorReading` and `getDeviceStatus` in `lib/supabase/queries.ts`. Not wired into dashboard components yet, that's Phase 2.
- Next.js structure cleanup: moved the `dashboard-01`/`login-03` shadcn block content into the official `(dashboard)`/`(auth)` route groups defined in `CLAUDE.md`, removed the old duplicate routes and the empty Next.js API route stubs (leftover from before `apps/api` existed), renamed the `apps/web` package from `sirami` to `sirami-web` to match `sirami-api`.
- Fixed `apps/web/.env.local`: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` had swapped values (the secret key had ended up in a `NEXT_PUBLIC_*` variable, which gets bundled into the browser). Fixed.
- Fixed a bug in `apps/api`: environment variables from `.env` were never loaded because plain Hono/Node doesn't read `.env` files automatically (unlike Next.js). Added `apps/api/src/loadEnv.ts`, imported first in `index.ts`.

## Git Incident

The previous commit history (4 commits) was lost during a local git re-init (through GitKraken) that Najmi ran himself, coinciding with this work session. The GitHub repo (`dzakwannajmi/sirami`) had never been pushed to, so there was no copy to recover from. Working tree files were unaffected, only the commit history was lost. The current project state was re-recorded through a new commit on a feature branch, not directly on `main`, per `CLAUDE.md` Section 5.

## Not Done Yet / Needs Najmi's Action

- Push the existing feature branch and open a PR (this session has no GitHub credential access).
- Two pre-existing TypeScript errors in `apps/web`, found during verification, outside Phase 1's scope.
- `apps/api/.env` holds real credentials, not committed (gitignored, as intended).

## Architecture Decisions Already Agreed

- `apps/api` uses `SUPABASE_SERVICE_ROLE_KEY` for all writes (bypasses RLS). `apps/web` only uses the anon/publishable key, read-only.
- Single-device schema, no `device_id`.
- Next.js route structure follows `(dashboard)`/`(auth)` exactly as defined in `CLAUDE.md` Section 4.
