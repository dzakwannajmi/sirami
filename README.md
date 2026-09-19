# Sirami

Sistem monitoring dan kontrol penyiraman tanaman berbasis IoT.

## Struktur

- `apps/web` — dashboard Next.js (frontend)
- `apps/api` — backend Hono, menerima data sensor dari ESP32 dan melayani `apps/web`
- `supabase/migrations` — skema database (SQL, dijalankan manual lewat Supabase SQL Editor atau `supabase db push`)
- `docs/progress/project-status.md` — riwayat progres dan keputusan proyek
- `CLAUDE.md` — aturan kerja, tech stack, dan batasan proyek

## Setup

1. Buat project Supabase baru (atau pakai yang sudah ada), lalu jalankan semua file di `supabase/migrations/` secara berurutan (0001, 0002, ...) lewat Supabase SQL Editor.
2. Salin `apps/web/.env.example` ke `apps/web/.env.local`, isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` dari Project Settings > API.
3. Salin `apps/api/.env.example` ke `apps/api/.env`, isi `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` (juga dari Project Settings > API — service_role, JANGAN pernah dipakai di `apps/web`).
4. Buat akun admin dashboard lewat Supabase Dashboard > Authentication > Users > Add user (centang "Auto Confirm User"). Email diperlakukan sebagai username di form login (lihat `apps/web/src/components/login-form.tsx`).
5. Install dependency dan jalankan dua server (dua terminal terpisah):

```
npm install
npm run dev --workspace apps/web
npm run dev --workspace apps/api
```

Dashboard jalan di `http://localhost:3000`, API di `http://localhost:3001` (sesuaikan `NEXT_PUBLIC_API_URL` di `apps/web/.env.local` kalau beda).

## Kontrol pompa

`PATCH /control/pump` dan `PATCH /control/mode` di `apps/api` mewajibkan token sesi Supabase Auth (dikirim dashboard otomatis setelah login) — tidak bisa dipanggil tanpa login.

Endpoint `POST /sensor` (dipanggil ESP32) opsional dikunci lewat `DEVICE_API_KEY` di `apps/api/.env` — kosongkan untuk menerima data tanpa header tambahan (default, kompatibel dengan firmware yang belum diupdate), atau isi dan kirim value yang sama lewat header `X-Device-Key` dari firmware ESP32.

## Mode pompa

`device_status.mode` bisa `manual` (tombol nyala/mati di dashboard) atau `auto` (server bandingkan `soil_moisture` terbaru ke `device_status.dry_threshold` tiap `POST /sensor` masuk, nyalakan pompa kalau di bawah ambang). Menekan tombol manual saat mode auto otomatis mengembalikan mode ke manual. Riwayat perubahan tercatat di tabel `pump_activity`, ditampilkan di dashboard.

Lihat `docs/progress/project-status.md` untuk detail arsitektur dan riwayat keputusan lengkap.
