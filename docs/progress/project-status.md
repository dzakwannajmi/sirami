# Sirami — Status Proyek

Terakhir diperbarui: 19 September 2026

## Fase saat ini

Fase 1 (Setup), Fase 2 (Monitoring), dan Fase 3 (Kontrol) selesai dan terverifikasi jalan di browser Najmi (dashboard tampil, kartu sensor live, language switcher ID/EN, tombol pompa mengubah `device_status.pump_on`). Fase 4 (Riwayat) sudah diimplementasikan di kode dan tampilannya sudah dikonfirmasi sesuai harapan Najmi.

## Ringkasan kerja

- Skema `sensor_data`/`device_status`, RLS read-only publik, tulis lewat service role key saja.
- `apps/api`: POST /sensor (ingest ESP32), GET /health (bukti koneksi Supabase), PATCH /control/pump (Fase 3, ubah `pump_on`).
- `apps/web`: useSensorData/useDeviceStatus (TanStack Query + Realtime, live tanpa refresh manual), useTogglePump (mutation dengan optimistic update), useSensorHistory (Fase 4, riwayat per rentang waktu + Realtime append).
- next-intl penuh: locale di URL (/id default, /en), middleware, route group [locale], LanguageSwitcher di header dashboard dan halaman login. Sudah dikonfirmasi jalan oleh Najmi.
- SectionCards: kartu suhu/kelembaban tanah/kelembaban udara/cahaya + status tanah + status device online/offline + kartu kontrol pompa (tombol nyala/mati).
- ChartAreaInteractive: grafik riwayat data sensor asli (bukan mock lagi), selector metrik (suhu/kelembaban tanah/kelembaban udara/cahaya) dan rentang waktu (24 jam/7 hari/30 hari).
- Threshold "tanah kering" (30%) masih placeholder, belum dikalibrasi ke sensor asli.
- DataTable masih mock (data dummy dokumen review), belum termasuk Fitur Wajib fase manapun, dibiarkan dulu sampai ada keputusan eksplisit dari Najmi.

## Fase 3: Kontrol pompa

Endpoint `PATCH /control/pump` di `apps/api/src/routes/control.ts`, menerima `{ pump_on: boolean }`, update `device_status` lewat service role key. `apps/web`: `lib/api/client.ts` memanggil endpoint itu lewat `NEXT_PUBLIC_API_URL`, hook `useTogglePump` (optimistic update, rollback di `onError`, berbagi query key dengan `useDeviceStatus`). Tombol tidak dikunci saat device offline (Definisi Selesai Fase 3 tidak mensyaratkan device fisik online). Belum ada endpoint GET untuk ESP32 polling command pompa, karena firmware di luar cakupan repo ini. **Sudah dites manual oleh Najmi, pompa nyala/mati sesuai tombol.**

## Fase 4: Riwayat data sensor

`getSensorHistory(hours)` di `queries.ts`, baca langsung dari `sensor_data` (anon key, bukan lewat `apps/api`), filter `recorded_at` dalam rentang jam yang dipilih, urut ascending, dibatasi 2000 baris. Hook `useSensorHistory(hours)`, cache per rentang waktu, Realtime menambah baris baru begitu ESP32 kirim data.

`ChartAreaInteractive` ditulis ulang total (sebelumnya data visitor palsu bawaan shadcn): selector metrik + selector rentang waktu (24 Jam/7 Hari/30 Hari, default 24 Jam sesuai Definisi Selesai "minimal 24 jam terakhir"). Opsi 7/30 hari ditambahkan karena komponennya sudah ada, bisa dipangkas kalau Najmi mau lebih ketat ke guardrail anti-over-engineering. **Sudah dikonfirmasi Najmi, tampilan sesuai harapan.**

## Insiden git (selesai dibereskan)

Riwayat commit lama (4 commit) hilang lewat re-init lokal (GitKraken) yang Najmi jalankan sendiri. Tidak ada di GitHub (belum pernah di-push), tidak bisa dipulihkan. File kerja tidak terpengaruh.

Repo GitHub `dzakwannajmi/sirami` sempat tidak punya branch `main` sama sekali (default branch-nya adalah `feature/restore-project-structure`). Sudah dibereskan: `feature/restore-project-structure` di-rename jadi `main` di GitHub, histori commit tetap utuh. Branch `feature/restore-project-structure` dan `feature/supabase-schema-setup` sudah dihapus (lokal dan remote), isinya sudah menyatu ke `main`.

Status sekarang: `main` satu-satunya branch di repo, sudah jadi default branch. Repo terhubung ke device bridge (folder lokal Najmi bisa dibaca/ditulis langsung dari sesi kerja bareng Claude).

## Fase 5: Polish (sedang berjalan)

Sudah selesai: warna status diselesaikan (aksen semantik terbatas, `--destructive` di `globals.css` diredam dan HANYA dipakai untuk indikator butuh perhatian: tanah kering, device offline; tombol pompa tidak lagi pakai warna itu). Sidebar dibersihkan dari nav mati bawaan shadcn (Lifecycle/Analytics/Projects/Settings/Get Help/Search/Data Library/Reports/Word Assistant, semua menuju "#"), branding palsu "Acme Inc.", dan menu akun user palsu (nav-user.tsx, avatar yang filenya tidak ada). File yang jadi dead code dihapus (nav-documents.tsx, nav-secondary.tsx, nav-projects.tsx, nav-user.tsx, team-switcher.tsx).

Temuan besar yang masih menunggu keputusan Najmi: `theme.css` (desain monokrom Anthropic yang didokumentasikan CLAUDE.md sebagai wajib dipakai) TIDAK PERNAH di-import di kode manapun. Tampilan dashboard yang sekarang jalan sepenuhnya dari palet default shadcn di `globals.css` (oklch, background putih, bukan cream `#faf9f5`), bukan dari token di `theme.css`. Perlu diputuskan: selaraskan `globals.css` ke token asli `theme.css`, atau anggap `theme.css` usang dan update dokumentasinya mengikuti kondisi nyata.

Halaman Tim (referensi komponen `profile-card` reactbits) belum dibuat, menunggu data anggota tim asli dari Najmi (tidak boleh pakai data contoh/placeholder di kode produksi sesuai CLAUDE.md Bagian 4).

Halaman login (`(auth)/login`) masih boilerplate shadcn 100% (tombol Apple/Google palsu, tidak ada logic, branding "Acme Inc."), tidak ada di Fitur Wajib, belum diputuskan mau dihapus, disederhanakan, atau memang direncanakan jadi fitur auth beneran nanti.

## Belum selesai / perlu tindakan Najmi

- `git push origin main`. Sengaja ditahan sampai akhir sesuai keputusan Najmi, beberapa commit lokal menunggu.
- Deploy ke Vercel, belum dilakukan.
- Konfirmasi threshold kelembaban tanah begitu ada data kalibrasi sensor asli.
- Putuskan nasib `DataTable` (hapus, ganti jadi tabel riwayat data sensor, atau biarkan sampai Fase 5).
- Kalau ada layanan deploy yang terhubung ke repo, cek pengaturan branch-nya sudah menunjuk ke `main`.
- Fase 5 (Polish): UI rapi dan responsif di HP dan desktop, belum dimulai.

## Keputusan arsitektur yang sudah disepakati

- `apps/api` pakai service role key (bypass RLS) untuk semua tulis. `apps/web` cuma anon/publishable key, read-only.
- Skema single-device, tanpa device_id.
- Data fetching: TanStack Query.
- i18n: next-intl, locale di URL, default id.

Catatan: file ini sekarang dijaga otomatis oleh Claude setelah tiap fase selesai, tidak perlu diedit manual oleh Najmi.
