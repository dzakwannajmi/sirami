# Sirami — Status Proyek

Terakhir diperbarui: 19 September 2026

## Fase saat ini

Fase 1 (Setup) selesai dan terverifikasi jalan (GET /health, POST /sensor sukses). Fase 2 (Monitoring) sudah dikerjakan di kode (TanStack Query + Supabase Realtime, next-intl, kartu sensor asli menggantikan mock), belum diverifikasi jalan di browser karena sandbox kerja ini tidak bisa menjalankan Next.js (platform binary beda dari Mac Najmi).

## Ringkasan kerja

- Skema `sensor_data`/`device_status`, RLS read-only publik, tulis lewat service role key saja.
- `apps/api`: POST /sensor (ingest ESP32), GET /health (bukti koneksi Supabase).
- `apps/web`: useSensorData/useDeviceStatus (TanStack Query + Realtime, live tanpa refresh manual).
- next-intl penuh: locale di URL (/id default, /en), middleware, route group [locale], LanguageSwitcher di header dashboard dan halaman login.
- SectionCards diganti total jadi kartu suhu/kelembaban tanah/kelembaban udara/cahaya + status tanah + status device online/offline.
- Threshold "tanah kering" (30%) masih placeholder, belum dikalibrasi ke sensor asli.
- ChartAreaInteractive dan DataTable masih mock, itu jatah Fase 4.

## Insiden git (selesai dibereskan)

Riwayat commit lama (4 commit) hilang lewat re-init lokal (GitKraken) yang Najmi jalankan sendiri, bertepatan dengan sesi sebelumnya. Tidak ada di GitHub (belum pernah di-push), tidak bisa dipulihkan. File kerja tidak terpengaruh.

Setelah insiden itu, repo GitHub `dzakwannajmi/sirami` sempat tidak punya branch `main` sama sekali (default branch-nya adalah `feature/restore-project-structure`, dan `feature/supabase-schema-setup` di-merge ke situ lewat PR #1, bukan ke `main`). Sudah dibereskan pada 19 September 2026:

- `feature/restore-project-structure` di-rename jadi `main` di GitHub (lewat `gh api .../branches/.../rename`), jadi histori commit tetap utuh, tidak ada merge/PR tambahan yang dibutuhkan.
- Sisa perubahan lokal yang belum ke-commit (penyederhanaan `docs/progress/project-status.md` jadi versi Bahasa Indonesia saja) di-commit lalu di-push langsung ke `main`.
- Branch `feature/restore-project-structure` dan `feature/supabase-schema-setup` sudah dihapus, baik lokal maupun remote, karena isinya sudah menyatu semua ke `main`.

Status sekarang: `main` satu-satunya branch di repo, sudah jadi default branch, histori lengkap dan bersih, working tree lokal Najmi sinkron dengan `origin/main` di commit `b85641f`.

## Belum selesai / perlu tindakan Najmi

- Jalankan `npm run dev --workspace apps/web`, cek kartu sensor tampil dan update otomatis.
- Konfirmasi threshold kelembaban tanah begitu ada data kalibrasi sensor asli.
- Kalau ada layanan deploy (Vercel dll) yang terhubung ke repo, cek pengaturan branch-nya sudah menunjuk ke `main` (bukan nama branch lama).

## Keputusan arsitektur yang sudah disepakati

- `apps/api` pakai service role key (bypass RLS) untuk semua tulis. `apps/web` cuma anon/publishable key, read-only.
- Skema single-device, tanpa device_id.
- Data fetching: TanStack Query.
- i18n: next-intl, locale di URL, default id.

Detail lengkap (dalam Bahasa Indonesia) ada di `docs/progress/project-status.md` dalam repo, di branch `main`.
