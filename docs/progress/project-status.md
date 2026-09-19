# Sirami — Progress Status

Last updated: September 19, 2026 · Terakhir diperbarui: 19 September 2026

---

# BAGIAN 1: BAHASA INDONESIA

## Fase Saat Ini

**Fase 1 (Setup) selesai**, sesuai Definisi Selesai di `CLAUDE.md`: `sensor_data` dan `device_status` bisa diisi dan dibaca lewat Supabase client. Diverifikasi lewat `GET /health` (baca) dan `POST /sensor` (tulis) di `apps/api`, keduanya sukses.

**Fase 2 (Monitoring) sudah dikerjakan di kode**, belum diverifikasi jalan di browser (perlu `npm run dev --workspace apps/web` di komputer Najmi, sandbox kerja ini tidak bisa jalankan Next.js karena beda platform binary).

## Yang Sudah Dikerjakan

### Fase 1
- Skema tabel `sensor_data` dan `device_status` di `supabase/migrations/0001_init_schema.sql`. Single-device (tanpa kolom `device_id`, sesuai non-goal multi-tenant). RLS aktif, read-only publik, tulis cuma lewat service role key.
- Supabase client: `apps/api/src/lib/supabase/client.ts` (service role, bypass RLS), `apps/web/src/lib/supabase/client.ts` (anon/publishable key, read-only).
- `apps/api`: `POST /sensor` (ingest data ESP32, insert ke `sensor_data`, tandai device online), `GET /health` (bukti koneksi Supabase jalan).
- Rapikan struktur Next.js: isi shadcn block `dashboard-01`/`login-03` dipindah ke route group resmi, hapus duplikat route lama dan Next.js API route kosong, rename package `apps/web` dari `sirami` jadi `sirami-web`.
- Perbaiki `apps/web/.env.local`: `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` sempat tertukar isi (secret key nyasar ke variabel yang ter-bundle ke browser). Sudah dibetulkan.
- Perbaiki bug di `apps/api`: env variable dari `.env` tidak pernah termuat (Hono/Node polos tidak otomatis baca `.env`, beda dari Next.js). Ditambahkan `apps/api/src/loadEnv.ts`.

### Fase 2
- Data fetching: **TanStack Query** dipilih (keputusan Bagian 3 `CLAUDE.md` yang sebelumnya belum diambil).
- `useSensorData` dan `useDeviceStatus` (`apps/web/src/hooks/`): fetch awal lewat TanStack Query, lalu subscribe ke Supabase Realtime, data baru langsung masuk ke query cache tanpa refresh manual.
- Setup `next-intl` lengkap: locale di path URL (`/id` default, `/en`), middleware, route group `[locale]` membungkus semua halaman, `NextIntlClientProvider` di `[locale]/layout.tsx`. Ini dikerjakan sebelum nulis teks kartu sensor supaya tidak melanggar aturan "tidak hardcode teks user-facing" di Bagian 4.
- `LanguageSwitcher` (`components/layout/`), dipasang di header dashboard dan halaman login, sesuai PRD "tombol ganti bahasa terlihat di semua halaman".
- `SectionCards` diganti total: dari kartu revenue/customer generik jadi kartu suhu, kelembaban tanah, kelembaban udara, cahaya (data asli lewat `useSensorData`), plus badge status tanah (kering/baik) dan status perangkat (online/offline). Teks dari `messages/id.json` dan `messages/en.json`.
- **Catatan**: threshold "tanah kering" masih angka placeholder (30%), belum dikalibrasi ke sensor ESP32 asli. Perlu dikonfirmasi Najmi begitu hardware siap.
- `ChartAreaInteractive` dan `DataTable` masih pakai `data.json` mock, itu memang jatah Fase 4 (Riwayat), sengaja belum disentuh.

## Insiden Git

Riwayat commit lama (4 commit) hilang lewat proses re-init lokal (GitKraken) yang dilakukan Najmi sendiri, bertepatan dengan sesi kerja ini. Repo GitHub (`dzakwannajmi/sirami`) belum pernah di-push jadi tidak ada salinan untuk dipulihkan. File kerja di disk tidak terpengaruh. Kondisi proyek dicatat ulang lewat commit-commit baru di feature branch, bukan langsung ke `main`, sesuai Bagian 5 `CLAUDE.md`.

## Belum Selesai / Perlu Tindakan Najmi

- Push feature branch (`feature/restore-project-structure`, lalu `feature/supabase-schema-setup`) dan buka PR (dari sesi kerja ini tidak ada akses kredensial GitHub).
- Jalankan `npm run dev --workspace apps/web`, buka `http://localhost:3000` (harus redirect ke `/id`), pastikan kartu sensor tampil dan berubah otomatis saat ada `POST /sensor` baru.
- Konfirmasi threshold kelembaban tanah "kering" begitu ada data kalibrasi sensor asli.
- `apps/api/.env` sudah terisi kredensial asli, tidak ter-commit (gitignored, sudah benar).

## Keputusan Arsitektur yang Sudah Disepakati

- `apps/api` pakai `SUPABASE_SERVICE_ROLE_KEY` untuk semua operasi tulis (bypass RLS). `apps/web` cuma pakai anon/publishable key, read-only.
- Skema single-device, tanpa `device_id`.
- Struktur route Next.js ikut `(dashboard)`/`(auth)`, sekarang dibungkus `[locale]` untuk kebutuhan i18n.
- Data fetching: TanStack Query.
- i18n: next-intl, locale di path URL, default `id`.

---

# PART 2: ENGLISH

## Current Phase

**Phase 1 (Setup) is done**, meeting the Definition of Done in `CLAUDE.md`: `sensor_data` and `device_status` can be written to and read through the Supabase client. Verified through `GET /health` (read) and `POST /sensor` (write) on `apps/api`, both succeeded.

**Phase 2 (Monitoring) has been implemented in code**, not yet verified running in a browser (needs `npm run dev --workspace apps/web` on Najmi's machine, this work session can't run Next.js due to a platform binary mismatch).

## What's Been Done

### Phase 1
- `sensor_data` and `device_status` schema in `supabase/migrations/0001_init_schema.sql`. Single-device (no `device_id`, matching the non-goal against multi-tenancy). RLS enabled, public read-only, writes only through the service role key.
- Supabase clients: `apps/api/src/lib/supabase/client.ts` (service role, bypasses RLS), `apps/web/src/lib/supabase/client.ts` (anon/publishable key, read-only).
- `apps/api`: `POST /sensor` (ingests ESP32 data, inserts into `sensor_data`, marks the device online), `GET /health` (live proof the Supabase connection works).
- Next.js structure cleanup: moved `dashboard-01`/`login-03` shadcn block content into the official route groups, removed old duplicate routes and empty Next.js API route stubs, renamed the `apps/web` package from `sirami` to `sirami-web`.
- Fixed `apps/web/.env.local`: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` had swapped values (the secret key ended up in a browser-bundled variable). Fixed.
- Fixed a bug in `apps/api`: `.env` was never loaded (plain Hono/Node doesn't read `.env` automatically, unlike Next.js). Added `apps/api/src/loadEnv.ts`.

### Phase 2
- Data fetching: **TanStack Query** chosen (the `CLAUDE.md` Section 3 decision that had been left open).
- `useSensorData` and `useDeviceStatus` (`apps/web/src/hooks/`): initial fetch through TanStack Query, then a Supabase Realtime subscription pushes new rows straight into the query cache, no manual refresh.
- Full `next-intl` setup: locale in the URL path (`/id` default, `/en`), middleware, a `[locale]` route group wrapping every page, `NextIntlClientProvider` in `[locale]/layout.tsx`. Done before writing any dashboard text, since `CLAUDE.md` Section 4 forbids hardcoded user-facing strings.
- `LanguageSwitcher` (`components/layout/`), mounted in the dashboard header and the login page, per the PRD's "visible language switcher on every page".
- `SectionCards` fully replaced: the generic revenue/customer mock cards are now temperature, soil moisture, air humidity, and light cards backed by real data from `useSensorData`, plus a soil status badge (dry/good) and a device online/offline badge. Labels come from `messages/id.json` and `messages/en.json`.
- **Note**: the "soil dry" threshold is still a placeholder (30%), not calibrated to the real ESP32 sensor yet. Needs Najmi's confirmation once the hardware is ready.
- `ChartAreaInteractive` and `DataTable` still render mock `data.json`, that wiring belongs to Phase 4 (History) and was intentionally left alone.

## Git Incident

The previous commit history (4 commits) was lost during a local git re-init (through GitKraken) that Najmi ran himself, coinciding with this work session. The GitHub repo (`dzakwannajmi/sirami`) had never been pushed to, so there was no copy to recover from. Working tree files were unaffected. The current project state was re-recorded through new commits on a feature branch, not directly on `main`, per `CLAUDE.md` Section 5.

## Not Done Yet / Needs Najmi's Action

- Push the feature branches (`feature/restore-project-structure`, then `feature/supabase-schema-setup`) and open PRs (this session has no GitHub credential access).
- Run `npm run dev --workspace apps/web`, open `http://localhost:3000` (should redirect to `/id`), confirm the sensor cards render and update automatically on a new `POST /sensor`.
- Confirm the soil-dry threshold once real sensor calibration data exists.
- `apps/api/.env` holds real credentials, not committed (gitignored, as intended).

## Architecture Decisions Already Agreed

- `apps/api` uses `SUPABASE_SERVICE_ROLE_KEY` for all writes (bypasses RLS). `apps/web` only uses the anon/publishable key, read-only.
- Single-device schema, no `device_id`.
- Next.js route structure follows `(dashboard)`/`(auth)`, now wrapped in `[locale]` for i18n.
- Data fetching: TanStack Query.
- i18n: next-intl, locale in the URL path, default `id`.
