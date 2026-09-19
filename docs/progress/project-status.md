# Sirami — Status Proyek

Terakhir diperbarui: 19 September 2026 (fix label dropdown, radius disamakan, language switcher pakai Combobox)

## Fase saat ini

Fase 1 (Setup), Fase 2 (Monitoring), Fase 3 (Kontrol), dan Fase 4 (Riwayat) selesai dan terverifikasi jalan di browser Najmi. Fase 5 (Polish) sedang berjalan: tiga keputusan terbuka (warna status, sidebar, theme.css/Team/login) sudah diputuskan Najmi dan sudah diimplementasikan.

## Ringkasan kerja

- Skema `sensor_data`/`device_status`, RLS read-only publik, tulis lewat service role key saja.
- `apps/api`: POST /sensor (ingest ESP32), GET /health (bukti koneksi Supabase), PATCH /control/pump (Fase 3, ubah `pump_on`).
- `apps/web`: useSensorData/useDeviceStatus (TanStack Query + Realtime, live tanpa refresh manual), useTogglePump (mutation dengan optimistic update), useSensorHistory (Fase 4, riwayat per rentang waktu + Realtime append).
- next-intl penuh: locale di URL (/id default, /en), middleware, route group [locale], LanguageSwitcher di header dashboard dan halaman login. Sudah dikonfirmasi jalan oleh Najmi.
- SectionCards: kartu suhu/kelembaban tanah/kelembaban udara/cahaya + status tanah + status device online/offline + kartu kontrol pompa (tombol nyala/mati, variant `outline` saat nyala, bukan `destructive` — nyala bukan kondisi bahaya).
- ChartAreaInteractive: grafik riwayat data sensor asli (bukan mock lagi), selector metrik (suhu/kelembaban tanah/kelembaban udara/cahaya) dan rentang waktu (24 jam/7 hari/30 hari).
- Halaman Team (`/team`): satu kartu preview (`ProfileCard`, adaptasi reactbits, efek warna diredam ke grayscale) menampilkan nama asli Najmi, tanpa data anggota tim lain — sengaja pratinjau saja, bukan roster lengkap (lihat Fase 5 di bawah).
- Halaman login (`/login`): form username/password polos (bukan lagi boilerplate Apple/Google), logic verifikasi ke database belum ada — menunggu fase auth beneran nanti.
- Threshold "tanah kering" (30%) masih placeholder, belum dikalibrasi ke sensor asli.
- `DataTable` boilerplate (skema dummy "document review", drag reorder, row selection, drawer) sudah DIHAPUS total, diganti `SensorHistoryTable` (`apps/web/src/components/sensor-history-table.tsx`): tabel baca-saja, cuma sorting + pagination (tanpa drag/selection/filter, sengaja lebih sederhana), pakai `useSensorHistory` yang sudah ada, selector rentang waktu sendiri (24 Jam/7 Hari/30 Hari sama seperti grafik), lima kolom bisa diurutkan (waktu, suhu, kelembaban tanah, kelembaban udara, cahaya), default urut waktu terbaru dulu. Key i18n baru `dashboard.table.*` ditambahkan ke `id.json` dan `en.json`. Sudah lolos `tsc --noEmit` dan `eslint` bersih; `next build` penuh tidak bisa dites di sesi ini karena mesin lokal tidak ada akses jaringan ke registry npm untuk unduh binary SWC platform-nya, jadi verifikasi visual akhir tetap perlu dilakukan Najmi sendiri lewat `npm run dev`.
- **Hover/select sidebar dan dropdown disamakan ke desain rujukan Najmi (19 Sep 2026):** Najmi kirim screenshot desain (sidebar sesi Claude sendiri, item terpilih ditandai fill abu-abu rounded pill polos tanpa border) dan minta gaya itu diterapkan ke hover/select sidebar Sirami dan dropdown menu. Dua celah ditemukan lewat baca source asli sebelum diubah: (1) `NavMain` ternyata tidak pernah menandai item mana yang aktif - highlight "Team" yang kelihatan di screenshot Najmi cuma efek hover, bukan status halaman aktif beneran. CSS sidebar-nya sendiri sudah punya treatment fill+font-medium yang persis sama untuk state `data-active`, cuma belum ada yang memasangnya - sekarang `NavMain` bandingkan pathname sekarang dengan url tiap item dan set `isActive`, jadi halaman yang sedang dibuka tetap tersorot. (2) `SelectItem` (dropdown metrik/rentang waktu) cuma menandai nilai terpilih dengan centang, tanpa background sama sekali, dan pakai `focus:` untuk hover padahal itu bukan atribut yang dipakai Base UI untuk state highlight/pilih item list. Diganti ke `data-[highlighted]` (atribut resmi Base UI), item dibulatkan mengikuti skala radius sidebar, dan nilai yang sedang terpilih dapat fill lebih pudar yang menetap (`data-[selected]:bg-accent/60`) supaya tetap kelihatan "ini yang dipilih" walau tidak sedang di-hover, beda dari fill penuh saat hover. Popup dropdown ditambah padding `p-1` supaya item terlihat renggang dari tepi, bukan mepet, sesuai desain rujukan. Sudah lolos `tsc --noEmit` dan `eslint` bersih.
- **Fix label dropdown, radius disamakan, language switcher pakai Combobox (19 Sep 2026):** dari screenshot dashboard yang jalan, Najmi temukan trigger dropdown metrik menampilkan key mentah ("soilMoisture") bukan label terjemahan ("Kelembaban Tanah") yang muncul di daftar popup-nya. Penyebabnya: `SelectValue` dari Base UI menampilkan value mentah kalau tidak dikasih fungsi formatter - tiga pemakaian `SelectValue` (select metrik di grafik, select rentang waktu versi mobile di grafik, select rentang waktu di tabel) sekarang dikasih fungsi `(value) => t(...)` yang sama persis dengan yang dipakai `SelectItem`-nya, jadi trigger dan popup selalu sinkron. Najmi juga minta radius item sidebar aktif disamakan ke radius dropdown (dropdown `rounded-lg`/10px, sidebar sebelumnya `rounded-md`/8px, kelihatan beda kalau dibandingkan) - sidebar dibulatkan ke `rounded-lg` juga. Terakhir, language switcher (tombol toggle Indonesia/Inggris) diganti total pakai Combobox dari Base UI sesuai desain yang diminta Najmi (ui.shadcn.com/docs/components/base/combobox) - `apps/web/src/components/ui/combobox.tsx` dibuat sebagai port versi ringkas (cuma varian trigger-button tanpa search input/chips, karena untuk daftar tetap dua item search box cuma menambah friksi, dan dokumentasi resmi Base UI-nya sendiri memang mendokumentasikan mode tanpa input ini sebagai konfigurasi "select-style" yang didukung, bukan workaround). Sudah lolos `tsc --noEmit` dan `eslint` bersih.
- **Bug ditemukan Najmi lewat `npm run dev` (langsung diperbaiki):** begitu dijalankan, dashboard crash total dengan error "cannot add `postgres_changes` callbacks for realtime:sensor_data_history_24 after `subscribe()`". Penyebabnya: `useSensorHistory` membuat nama channel Supabase Realtime cuma dari nilai `hours` (`sensor_data_history_24`), dengan asumsi cuma satu komponen yang pernah memakai satu rentang waktu tertentu di satu halaman. Asumsi itu pecah begitu `SensorHistoryTable` ditambahkan, karena defaultnya sama-sama 24 jam seperti `ChartAreaInteractive` - keduanya bikin channel dengan nama identik, dan Supabase mengembalikan objek channel yang sama untuk nama topik yang sama, jadi panggilan `.on()` kedua jatuh ke channel yang sudah `.subscribe()` dan error. Diperbaiki di `useSensorHistory.ts`: tiap instance hook sekarang dapat nama channel unik lewat `useId()`, dan handler insert-nya dicek dulu (dedupe by row `id`) supaya dua channel independen yang menerima event INSERT yang sama tidak dobel menambahkan baris ke query cache yang mereka bagi. Sudah lolos `tsc --noEmit` dan `eslint` lagi.
- Halaman Simulasi: DISEMBUNYIKAN SEMENTARA atas permintaan Najmi. Riwayatnya: awalnya dibuat sebagai embed Wokwi (`/simulasi`, iframe ke project Wokwi Najmi), lalu Najmi minta pindah ke Tinkercad supaya lebih interaktif. Percobaan pindah ke Tinkercad terhenti karena dua alasan konkret: (1) Tinkercad tidak punya part ESP32 maupun DHT22 sama sekali (sudah dicek langsung lewat pencarian komponennya, hasilnya kosong), jadi replika presisi dari rangkaian Wokwi tidak memungkinkan; (2) wiring kabel antar komponen di kanvas Tinkercad lewat automation koordinat piksel terbukti terlalu tidak presisi dan berisiko (beberapa percobaan malah menggeser komponen atau kanvas, bukan bikin kabel), jadi dihentikan sebelum merusak apa pun. Najmi lalu memutuskan untuk sementara tidak menampilkan halaman ini sama sekali daripada memaksakan salah satu opsi. Yang terjadi di kode: link sidebar "Simulasi" dihapus, dan folder route-nya di-rename dari `simulasi` jadi `_simulasi_hidden` (konvensi Next.js: folder berawalan underscore tidak dirouting), jadi `/simulasi` sekarang 404. Kode halaman lama (embed Wokwi) TIDAK dihapus, cuma diparkir, gampang dikembalikan kalau Najmi mau lanjutkan nanti (baik lanjut Wokwi atau lanjut coba Tinkercad, mungkin dengan Najmi sendiri yang selesaikan wiring-nya karena itu jauh lebih cepat dikerjakan manusia langsung daripada lewat automation).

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

Tiga keputusan sudah diambil Najmi dan sudah diimplementasikan:

1. **Warna status** — "aksen semantik terbatas": `--destructive` di `globals.css` diredam dan HANYA dipakai untuk indikator butuh perhatian (tanah kering, device offline). Tombol pompa tidak lagi pakai warna itu saat nyala.
2. **Sidebar** — dibersihkan dari nav mati bawaan shadcn (Lifecycle/Analytics/Projects/Settings/Get Help/Search/Data Library/Reports/Word Assistant, semua menuju "#"), branding palsu "Acme Inc.", dan menu akun user palsu (nav-user.tsx, avatar yang filenya tidak ada). File dead code dihapus (nav-documents.tsx, nav-secondary.tsx, nav-projects.tsx, nav-user.tsx, team-switcher.tsx). `staggered-menu` reactbits sengaja tidak dipakai di sini — disimpan untuk landing page terpisah nanti, per keputusan Najmi.
3. **theme.css, Team, login** — Najmi menjawab: "iya pakai theme.css dan buat team tidak usah dulu tapi cukup tampilkan satu card aja aku mau lihat tampilannya buat login nanti tidak perlu google dan apple karena itu pure dari database aja seperti admin dan pw nya gitu". Tiga hal ini sudah dikerjakan:
   - `theme.css` (token desain monokrom Anthropic) ternyata tidak pernah di-import ke kode manapun — dashboard sebelumnya jalan dari palet default shadcn. Sekarang nilai `theme.css` (background cream `#faf9f5`, foreground `#141413`, turunan `color-mix()` untuk secondary/muted/accent/sidebar) sudah disalin ke `:root` di `globals.css` (arsitektur Tailwind v4 `@theme inline` baca token dari sana, bukan dari file yang di-`@import` langsung). Card/popover/sidebar sengaja dibiarkan terang (cream), belum diinversi jadi blok gelap solid seperti satu baris di `design-system.md` — ditandai jelas di komentar `theme.css` sebagai keputusan yang gampang diubah kalau Najmi mau tampilan lebih tegas. Mode gelap (`.dark`) tidak disentuh, belum ada toggle-nya.
   - Halaman Team (`/team`) dibuat dengan satu `ProfileCard` (adaptasi TypeScript dari reactbits, fisika tilt 3D dipertahankan, semua warna—pita holografik pelangi, glow biru, glare ungu/biru, gradasi teks nama—diredam ke grayscale sesuai CLAUDE.md 3.1) menampilkan nama asli Najmi saja, dengan catatan di halaman bahwa ini pratinjau tampilan, bukan roster lengkap. Nav "Team" di sidebar sudah dikembalikan, sekarang menuju rute nyata.
   - Halaman login disederhanakan jadi form username/password polos (tanpa Apple/Google, tanpa sign-up/forgot-password/ToS), branding diganti ke "Sirami". Logic verifikasi ke database sengaja belum ditulis (`nanti`), submit handler saat ini cuma mencegah full-page reload.

Belum ada di Fase 5: cek responsif menyeluruh di HP (Definisi Selesai "Dashboard bisa dibuka di HP dan desktop tanpa elemen rusak") — komponen shadcn yang dipakai sejauh ini sudah responsive-by-default, tapi belum ada pengecekan manual end-to-end oleh Najmi di perangkat HP asli.

## Fase 5: Redesign ke gaya Supabase

Setelah theme.css di-wiring (di atas), Najmi minta ganti arah desain sepenuhnya: bukan lagi monokrom ala Anthropic, tapi gaya modern seperti supabase.com (kanvas putih/abu-abu netral, border hairline tipis, satu warna aksen emerald yang dipakai jarang). Tiga keputusan cakupan ditanyakan lewat AskUserQuestion dan dijawab Najmi:

1. Bentuk komponen ikut skala radius Supabase (tombol 6px, card 12px) — bukan lagi kotak tajam.
2. Teks tombol/label jadi normal case, weight 500 — bukan lagi UPPERCASE tracking lebar.
3. Emerald (`#3ecf8e`) dibatasi ke tombol CTA saja (`--brand` token terpisah dari `--primary`), tidak dipakai untuk badge status "baik"/"online" walau cocok secara makna, supaya tetap konsisten dengan prinsip "hijau harus langka" dari Supabase.

Yang berubah: `globals.css` (background/foreground jadi netral, card jadi putih literal bukan color-mix, border/input jadi hairline abu-abu `#dfdfdf`, token `--brand`/`--brand-hover`/`--brand-foreground` baru), font body dari Noto Sans ke Inter (pengganti open-source untuk Circular, font asli Supabase), Playfair Display (font judul serif uppercase lama) dihapus total. Komponen yang diupdate: button, badge (sekarang pill terisi, bukan teks polos), card, input, select, toggle, label, sidebar, tooltip, sheet/drawer (judul saja).

Sengaja TIDAK disentuh: checkbox, dropdown-menu, dan bagian non-judul drawer, karena hanya dipakai DataTable yang masih mock dan belum diputuskan nasibnya — restyle komponen yang cuma melayani fitur belum pasti dianggap buang-buang usaha untuk saat ini.

`docs/design-system.md` dan `theme.css` sudah ditulis ulang total mengikuti sistem baru, dengan bagian eksplisit yang membedakan "sudah dipakai di kode" vs "spec sumber tapi tidak relevan untuk dashboard" (mis. skala tipe hero 64px, kartu pricing), supaya tidak jadi dokumentasi basi lagi seperti insiden theme.css sebelumnya.

## Belum selesai / perlu tindakan Najmi

- `git push origin main`. Sengaja ditahan sampai akhir sesuai keputusan Najmi. Total 23 commit lokal menunggu: insiden git, Fase 3, Fase 4, polish sidebar/warna, dokumentasi progres, theme.css wiring, login simplification, Team page, redesign Supabase, fix bug CSS, fix dropdown, halaman Simulasi, halaman Simulasi disembunyikan, DataTable diganti tabel riwayat sensor, dokumentasi DataTable, fix crash Realtime channel, dokumentasi fix Realtime, hover/select sidebar dan dropdown, dokumentasi hover/select, fix label dropdown + radius + Combobox language switcher.
- Deploy ke Vercel, belum dilakukan.
- Cek manual tampilan dashboard di HP asli (bagian dari Definisi Selesai Fase 5).
- Konfirmasi threshold kelembaban tanah begitu ada data kalibrasi sensor asli.
- Logic auth database beneran untuk halaman login (sengaja ditunda Najmi, "nanti").
- `@dnd-kit/*` di `package.json` sekarang tidak dipakai lagi (cuma dipakai `DataTable` lama yang sudah dihapus) — belum dihapus dari dependency, sengaja ditunda supaya tidak perlu jalankan install ulang di sesi ini, tunggu keputusan Najmi.
- Kalau ada layanan deploy yang terhubung ke repo, cek pengaturan branch-nya sudah menunjuk ke `main`.

## Keputusan arsitektur yang sudah disepakati

- `apps/api` pakai service role key (bypass RLS) untuk semua tulis. `apps/web` cuma anon/publishable key, read-only.
- Skema single-device, tanpa device_id.
- Data fetching: TanStack Query.
- i18n: next-intl, locale di URL, default id.
- Auth (rencana): database-backed, satu akun admin (username + password), tanpa OAuth pihak ketiga.

Catatan: file ini sekarang dijaga otomatis oleh Claude setelah tiap fase selesai, tidak perlu diedit manual oleh Najmi.
