# CLAUDE.md — Sirami

Dokumen ini adalah aturan kerja untuk proyek Sirami: sistem monitoring dan kontrol penyiraman tanaman berbasis IoT. Setiap perubahan pada dokumen ini harus disetujui pemilik proyek (Najmi) sebelum berlaku.

This document is the working ruleset for Sirami: an IoT-based plant monitoring and irrigation control system. Any change to this document requires approval from the project owner (Najmi) before it takes effect.

---

# BAGIAN 1: BAHASA INDONESIA

## 1. Ringkasan Proyek

Sirami adalah dashboard web yang menampilkan data sensor tanaman secara realtime (kelembaban tanah, suhu, kelembaban udara, cahaya) dan memberi kontrol manual atas pompa misting. Perangkat keras (ESP32 + sensor) berada di repositori terpisah dan bukan tanggung jawab repo ini.

Repo ini berbentuk monorepo dengan dua aplikasi terpisah:
- `apps/web` — dashboard Next.js (frontend), yang dilihat dan dipakai user.
- `apps/api` — backend (Hono), menerima data dari ESP32 dan melayani permintaan dari `apps/web`.

Kedua aplikasi berbagi satu database Supabase yang sama.

Proyek ini dikerjakan untuk tugas kuliah dengan tim kecil (2-3 orang). Target bukan produk komersial, target adalah sistem yang berjalan stabil, mudah dijelaskan saat presentasi, dan mudah dikembangkan lebih lanjut kalau diperlukan.

## 2. Tujuan dan Non-Tujuan

Tujuan proyek:
- Menampilkan data sensor secara realtime di dashboard web.
- Memberi status yang jelas: apakah tanah kering, apakah pompa menyala, apakah perangkat online.
- Memberi kontrol manual (ON/OFF pompa) dari dashboard.
- Menyimpan riwayat data untuk ditampilkan sebagai grafik.
- Menyediakan dashboard dalam dua bahasa: Indonesia dan Inggris, dengan tombol ganti bahasa yang terlihat di semua halaman.

Yang secara sengaja tidak dikerjakan (non-tujuan):
- Autentikasi multi-role atau multi-tenant. Cukup satu login admin kalau memang perlu login.
- Machine learning atau prediksi otomatis. Logika kontrol cukup berbasis threshold.
- Aplikasi mobile native. Dashboard web yang responsif sudah cukup.
- Microservice lebih dari dua aplikasi ini. `apps/web` dan `apps/api` sudah cukup untuk skala proyek. Tidak menambah aplikasi/service ketiga (misalnya worker terpisah, service notifikasi sendiri) tanpa didiskusikan.
- Custom message broker atau server realtime sendiri. Pakai Supabase Realtime.
- Fitur notifikasi lanjutan (AI agent, dsb) di tahap awal. Kalau dibutuhkan nanti, mulai dari solusi paling sederhana (Telegram Bot API), bukan platform baru.

## 3. Tech Stack yang Dipakai

| Layer | Pilihan | Catatan |
|---|---|---|
| Struktur repo | Monorepo, npm workspaces | `apps/web` (frontend) dan `apps/api` (backend), satu `node_modules` di root |
| Frontend | Next.js (App Router) | Hanya urusan tampilan, fetch ke `apps/api` lewat HTTP |
| Backend | Hono | Ringan, TypeScript-native, gaya routing mirip Next.js Route Handler jadi mudah dipindah dari draf awal. Bisa diganti Express kalau Najmi lebih nyaman dengan itu, catat alasannya di sini kalau diganti |
| Bahasa | TypeScript, strict mode | Dipakai di `apps/web` dan `apps/api`. Tidak ada `any` tanpa alasan yang dituliskan sebagai komentar |
| Database | Supabase (PostgreSQL) | Tabel utama: `sensor_data`, `device_status`. Diakses dari `apps/api`, bukan langsung dari `apps/web` |
| Realtime | Supabase Realtime | Dashboard subscribe langsung ke Supabase Realtime dari `apps/web`, tidak lewat `apps/api` |
| Styling | Tailwind CSS | |
| Komponen UI | shadcn/ui | Kustomisasi lewat props dan `theme.css`, bukan copy-paste ulang komponen |
| Komponen interaktif/animasi | reactbits.dev | Dipakai terbatas: kartu profil, menu mobile, tombol utama (lihat 3.1) |
| Grafik | shadcn/ui charts | Bawaan shadcn (berbasis Recharts), konsisten dengan komponen dashboard lain |
| Icon | Lucide React | |
| Data fetching | SWR atau TanStack Query | Pilih satu di awal proyek dan konsisten dipakai di semua halaman |
| Hosting dashboard | Vercel | |
| Hosting database | Supabase Cloud | Free tier cukup untuk skala tugas kuliah |
| Komunikasi ESP32 ke backend | HTTP POST (JSON) ke `apps/api` | MQTT jadi opsi lanjutan, bukan default |
| Komunikasi `apps/web` ke `apps/api` | HTTP fetch (JSON) | Base URL disimpan di `NEXT_PUBLIC_API_URL`, `apps/api` mengaktifkan CORS terbatas hanya untuk origin `apps/web` |

Perangkat keras dan firmware (ESP32, sensor, aktuator) berada di luar cakupan repo ini.

## 3.1 Desain UI dan Referensi Komponen

Dashboard mengikuti design token di `theme.css`, yang diturunkan dari `docs/design-system.md` (gaya monokrom, minimalis institusional, terinspirasi anthropic.com: dua warna utama, hitam pekat `#141413` dan krem pucat `#faf9f5`, tanpa warna aksen). `docs/design-system.md` jadi dokumen rationale (kenapa token-nya begitu, termasuk catatan aksesibilitas), sedangkan `theme.css` adalah implementasi CSS variable-nya yang benar-benar dipakai di kode. Tidak menulis warna atau ukuran font secara hardcode di komponen, semua nilai diambil dari CSS variable di `theme.css`.

Beberapa bagian `theme.css` ditandai "turunan, belum diverifikasi" karena `docs/design-system.md` diekstrak dari situs marketing anthropic.com, bukan dari aplikasi dashboard, jadi tidak semua kebutuhan UI (hover state, hierarki heading, warna status) ada padanannya di sumber. Bagian bertanda ini didiskusikan dulu sebelum dipakai final, terutama soal warna status (tanah kering, pompa menyala, perangkat offline), karena skema 2 warna murni dari sumber belum menjawab kebutuhan itu.

Referensi komponen yang dipakai:

| Kebutuhan | Sumber | Komponen |
|---|---|---|
| Layout dashboard utama | shadcn/ui blocks | `dashboard-01` |
| Sidebar navigasi | shadcn/ui blocks | `sidebar-07` |
| Halaman login | shadcn/ui blocks | `login-03` |
| Grafik data sensor (histori suhu, kelembaban, dll) | shadcn/ui charts | Komponen chart bawaan shadcn (dibangun di atas Recharts) |
| Kartu profil tim (halaman "Tim") | reactbits.dev | `profile-card` |
| Navigasi mobile (hamburger menu) | reactbits.dev | `staggered-menu` |
| Tombol aksi utama (misalnya tombol ON/OFF pompa) | reactbits.dev | `specular-button` |

Aturan pemakaian:

- Blocks dari shadcn/ui dipakai sebagai starting point, disesuaikan warnanya dengan `theme.css`, bukan dipakai dengan warna default shadcn.
- Komponen dari reactbits.dev dipakai secukupnya untuk elemen yang butuh sentuhan interaktif/animasi (kartu profil, menu mobile, tombol utama). Tidak menambah komponen animasi reactbits.dev di luar tiga yang disebutkan tanpa didiskusikan, supaya dashboard tidak kebanyakan animasi dan tetap terasa "minimal" sesuai arah desain di `theme.css`.
- Komponen reactbits.dev aslinya banyak yang pakai warna/glow sebagai bagian efek visualnya (misalnya glow di `profile-card`, efek specular di `specular-button`). Karena `theme.css` sekarang monokrom tanpa warna aksen, efek-efek itu diredam ke skala hitam-putih/abu (opacity, brightness), tidak menambah warna baru di luar `theme.css` demi "biar keliatan bagus".
- Chart histori data sensor pakai komponen chart shadcn/ui, bukan Tremor, supaya visual chart konsisten dengan komponen dashboard lain yang juga dari shadcn/ui.
- Sebelum menempel komponen baru dari reactbits.dev atau shadcn/ui, cek dulu apakah kebutuhan itu sudah bisa dipenuhi komponen shadcn/ui dasar (button, card, badge, dll) yang sudah ada di proyek.

## 4. Aturan Coding

- Kode produksi (termasuk komentar dan nama variabel) ditulis dalam Bahasa Inggris.
- Diskusi dan penjelasan boleh ditulis dalam Bahasa Indonesia. Commit message wajib ditulis dalam Bahasa Inggris.
- Tidak ada placeholder atau kode tebakan yang ikut masuk ke branch utama. Kode yang di-commit ke `main` harus mencerminkan implementasi final, bukan draf.
- Setiap route handler di `apps/api` harus menangani error secara eksplisit, tidak membiarkan exception naik tanpa ditangkap.
- Tidak menambah dependency baru tanpa alasan yang dicatat di commit message atau PR description.
- Struktur folder mengikuti pola monorepo, dipisah jelas antara `apps/web` dan `apps/api`, tidak ada file konfigurasi Next.js atau backend yang nyampah di root repo. Struktur dasar yang dipakai:

  ```
  sirami/
    README.md
    CLAUDE.md
    package.json          # root workspace, tidak berisi dependency aplikasi
    docs/
      design-system.md    # rationale desain resmi (sumber token theme.css)
    apps/
      web/                # frontend
        src/
          app/
            (dashboard)/
              page.tsx
              layout.tsx
            (auth)/
              login/
                page.tsx
          components/
            ui/            # komponen dasar shadcn/ui, tidak diubah manual di luar generator
            dashboard/      # komponen khusus dashboard (chart, status card, dll)
            layout/         # sidebar, navbar, language switcher
          lib/
            api/            # client fetch ke apps/api
            supabase/       # supabase client untuk Realtime subscription
            i18n/           # konfigurasi dan file terjemahan
            utils/          # fungsi utilitas murni, tidak bergantung React
          types/
            sensor.ts
            device.ts
          styles/
            theme.css
      api/                 # backend
        src/
          index.ts          # entry point, setup Hono app dan middleware CORS
          routes/
            sensor.ts
            control.ts
          lib/
            supabase/       # supabase client untuk query dan insert
          types/
            sensor.ts
            device.ts
  ```

  Setiap folder baru di luar struktur ini didiskusikan dulu sebelum dibuat. File yang isinya cuma satu fungsi kecil tidak dipisah jadi folder sendiri, cukup taruh di file yang relevan di `lib/utils/`. Tipe data yang dipakai bersama (`sensor.ts`, `device.ts`) boleh terlihat duplikat di `apps/web/src/types` dan `apps/api/src/types` di tahap awal karena keduanya belum digabung ke package `shared`. Pembuatan package `shared` untuk hilangkan duplikasi ini didiskusikan dulu kalau dirasa perlu, tidak dibuat di awal sebagai antisipasi.
- Nama tabel dan kolom database memakai `snake_case`. Nama variabel dan fungsi TypeScript memakai `camelCase`.
- Nama file kode tidak memakai nama proyek ("Sirami") sebagai bagian dari nama file. Salah: `Sirami.index.ts`. Benar: `index.ts`.
- Nama file dan nama fungsi atau variabel multi-kata tidak memakai tanda hubung (`-`). Pakai `camelCase`. Salah: `looping-manual.ts`, `looping-Manual`. Benar: `loopingManual.ts`, `loopingManual`.
- Sebelum menambah abstraksi baru (helper, wrapper, custom hook), pastikan dipakai di lebih dari satu tempat. Abstraksi untuk satu pemakaian saja tidak dibuat.
- Semua teks yang tampil ke user (label, status, pesan error, judul chart) diambil dari file terjemahan (Indonesia dan Inggris), tidak ditulis hardcode langsung di komponen. Library i18n dipilih satu di awal proyek (misalnya `next-intl`) dan dipakai konsisten di semua halaman.

## 5. Alur Kerja Git

- Repo bersifat privat dengan kontributor terbatas (2-3 orang).
- Kerja di branch fitur (`feature/nama-fitur`), tidak langsung ke `main`.
- Pull Request dibuka sebelum merge ke `main`, minimal direview satu anggota tim lain.
- Commit message ditulis dalam Bahasa Inggris, langsung menyebut apa yang berubah dan kenapa, tanpa basa-basi pembuka seperti "This commit covers" atau "Made changes to". Pesan mengikuti gaya skill `/stop-slop`: kalimat aktif, tanpa kata pengisi ("just", "simply", "basically" dan sejenisnya), tanpa tanda hubung panjang (em dash), langsung ke inti perubahan.
  - Salah: "Made some changes to the dashboard part which is actually pretty important for performance."
  - Benar: "Fix realtime query in dashboard, previously refetched every 2 seconds."
- Tidak ada footer atau baris co-author yang menyebut Claude atau Anthropic di commit message (contoh yang tidak dipakai: baris "🤖 Generated with Claude Code" atau "Co-Authored-By: Claude <noreply@anthropic.com>"). Commit message berhenti setelah menjelaskan perubahan, tanpa tambahan atribusi tool apa pun.

## 6. PRD (Product Requirements Document)

### 6.1 Target Pengguna
Mahasiswa atau pemilik tanaman rumahan yang ingin memantau kondisi tanaman dari jarak jauh dan menyalakan penyiraman tanpa harus datang langsung ke lokasi.

### 6.2 Fitur Wajib (Must Have)
- Kartu data realtime: suhu, kelembaban udara, kelembaban tanah, cahaya.
- Status ringkas: "Tanah Kering, Perlu Disiram" atau "Kondisi Baik".
- Grafik riwayat data (harian).
- Tombol kontrol manual ON/OFF pompa.
- Indikator status perangkat: online atau offline.
- Dukungan dua bahasa (Indonesia dan Inggris) untuk seluruh teks di dashboard, termasuk label chart dan pesan status.

### 6.3 Fitur Opsional (Nice to Have)
- Mode Auto/Manual untuk pompa.
- Threshold kelembaban tanah yang bisa diatur user.
- Riwayat aktivitas (log kapan pompa menyala/mati).
- Dark mode pada dashboard.

### 6.4 Di Luar Cakupan (Out of Scope)
- Multi-user dengan role berbeda.
- Prediksi kebutuhan air berbasis machine learning.
- Integrasi dengan asisten AI eksternal (OpenClaw atau sejenisnya).
- Sensor level air pada tandon (kecuali ditambahkan sebagai hardware baru di fase lanjutan).

## 7. Capaian Kerja (Milestones)

| Fase | Target | Definisi Selesai |
|---|---|---|
| Fase 1: Setup | Project Next.js dan Supabase siap, skema tabel dibuat | `sensor_data` dan `device_status` bisa diisi dan dibaca lewat Supabase client |
| Fase 2: Monitoring | Dashboard menampilkan data sensor realtime | Data yang masuk lewat API muncul di dashboard tanpa refresh manual |
| Fase 3: Kontrol | Tombol ON/OFF berfungsi | Klik tombol mengubah `device_status` di database dan tercermin di UI |
| Fase 4: Riwayat | Grafik data historis tampil | Grafik menampilkan data minimal 24 jam terakhir |
| Fase 5: Polish | UI rapi, responsif, siap presentasi | Dashboard bisa dibuka di HP dan desktop tanpa elemen rusak |

Fase dikerjakan berurutan. Fase berikutnya tidak dimulai sebelum Definisi Selesai fase sebelumnya tercapai.

## 8. Batasan Kerja (Guardrail Anti-Over-Engineering)

Sebelum menambah sesuatu yang tidak ada di daftar Fitur Wajib atau Capaian Kerja, tanyakan dulu ke pemilik proyek. Aturan berikut berlaku selama proyek belum melewati Fase 5:

- Tidak menambah library baru untuk mengganti library yang sudah dipilih di Bagian 3, kecuali library yang ada benar-benar tidak bisa memenuhi kebutuhan.
- Tidak membuat sistem autentikasi kustom. Kalau butuh login, pakai Supabase Auth apa adanya.
- Tidak menambah aplikasi ketiga di luar `apps/web` dan `apps/api` tanpa didiskusikan. Kebutuhan baru diusahakan masuk ke salah satu dari dua aplikasi ini dulu.
- Tidak menambah fitur AI atau otomatisasi kompleks sebelum fitur dasar (monitoring dan kontrol manual) selesai dan stabil.
- Tidak melakukan refactor besar tanpa alasan konkret (bug, kebutuhan fitur baru yang jelas). Refactor demi "kelihatan lebih rapi" ditunda sampai proyek selesai.

## 9. Kontak dan Keputusan

Keputusan akhir arsitektur dan scope ada di tangan Najmi. Perubahan pada aturan di dokumen ini dicatat lewat commit terpisah dengan pesan yang menjelaskan alasan perubahan.

`docs/design-system.md` adalah dokumen rationale desain resmi (per 19 September 2026, menggantikan draf awal gaya "warm editorial"). `theme.css` adalah implementasi CSS variable dari dokumen itu dan jadi file yang benar-benar dibaca kode. Kalau ada perubahan desain: `docs/design-system.md` diubah dulu (kalau memang rationale-nya berubah), baru `theme.css` disesuaikan, baru komponen menyesuaikan ke `theme.css`. Tidak mengubah warna langsung di komponen tanpa lewat urutan ini.

**Catatan keputusan arsitektur:** per 19 September 2026, frontend dan backend dipisah jadi dua aplikasi (`apps/web` dan `apps/api`) dalam satu monorepo, menggantikan rencana awal satu aplikasi Next.js dengan API Route bawaan. Alasan pemisahan ini dicatat oleh Najmi sendiri di luar dokumen ini kalau diperlukan untuk laporan.

---

# PART 2: ENGLISH

## 1. Project Summary

Sirami is a web dashboard that displays real-time plant sensor data (soil moisture, temperature, humidity, light) and provides manual control over a misting pump. The hardware (ESP32 and sensors) lives in a separate repository and falls outside this repo's responsibility.

This repo is a monorepo with two separate applications:
- `apps/web` — the Next.js dashboard (frontend), what the user sees and uses.
- `apps/api` — the backend (Hono), receives data from the ESP32 and serves requests from `apps/web`.

Both applications share the same Supabase database.

The project serves a university assignment with a small team (2-3 people). The goal is not a commercial product. The goal is a system that runs reliably, explains itself well during a presentation, and stays easy to extend if the need arises.

## 2. Goals and Non-Goals

Goals:
- Display sensor data in real time on the web dashboard.
- Show a clear status: whether the soil is dry, whether the pump is running, whether the device is online.
- Provide manual control (pump ON/OFF) from the dashboard.
- Store historical data for chart display.
- Offer the dashboard in two languages, Indonesian and English, with a visible language switcher on every page.

Deliberate non-goals:
- Multi-role or multi-tenant authentication. A single admin login covers the need, if login is required at all.
- Machine learning or automated prediction. Threshold-based logic covers the control needs.
- A native mobile app. A responsive web dashboard covers this.
- More microservices beyond these two apps. `apps/web` and `apps/api` cover this project's scale. No third app or service (a separate worker, a standalone notification service) gets added without discussion.
- A custom message broker or self-hosted realtime server. Supabase Realtime covers this.
- Advanced notification features (AI agents and similar) at the early stage. If needed later, start with the simplest solution (Telegram Bot API), not a new platform.

## 3. Tech Stack

| Layer | Choice | Note |
|---|---|---|
| Repo structure | Monorepo, npm workspaces | `apps/web` (frontend) and `apps/api` (backend), one shared root `node_modules` |
| Frontend | Next.js (App Router) | Handles display only, fetches `apps/api` over HTTP |
| Backend | Hono | Lightweight, TypeScript-native, its routing style closely mirrors Next.js Route Handlers so early draft logic ports over easily. Can be swapped for Express if Najmi prefers it, record the reason here if swapped |
| Language | TypeScript, strict mode | Used in both `apps/web` and `apps/api`. No `any` without a written justification in a comment |
| Database | Supabase (PostgreSQL) | Main tables: `sensor_data`, `device_status`. Accessed from `apps/api`, not directly from `apps/web` |
| Realtime | Supabase Realtime | The dashboard subscribes directly to Supabase Realtime from `apps/web`, not through `apps/api` |
| Styling | Tailwind CSS | |
| UI components | shadcn/ui | Customize through props and `theme.css`, not by copy-pasting components repeatedly |
| Interactive/animated components | reactbits.dev | Limited use: profile card, mobile menu, primary button (see 3.1) |
| Charts | shadcn/ui charts | Built-in shadcn chart component (built on Recharts), consistent with the rest of the dashboard |
| Icons | Lucide React | |
| Data fetching | SWR or TanStack Query | Pick one at project start and use it consistently across pages |
| Dashboard hosting | Vercel | |
| Database hosting | Supabase Cloud | Free tier covers this assignment's scale |
| ESP32-to-backend communication | HTTP POST (JSON) to `apps/api` | MQTT stays an optional upgrade path, not the default |
| `apps/web`-to-`apps/api` communication | HTTP fetch (JSON) | Base URL stored in `NEXT_PUBLIC_API_URL`, `apps/api` enables CORS restricted to `apps/web`'s origin only |

Hardware and firmware (ESP32, sensors, actuators) fall outside this repo's scope.

## 3.1 UI Design and Component References

The dashboard follows the design tokens in `theme.css`, derived from `docs/design-system.md` (a monochrome, minimalist-institutional style inspired by anthropic.com: two core colors, near-black `#141413` and pale cream `#faf9f5`, no accent color). `docs/design-system.md` is the rationale document (why the tokens are what they are, including accessibility notes), while `theme.css` is the CSS variable implementation actually consumed by the code. No component hardcodes a color or font size; every value comes from a CSS variable defined in `theme.css`.

Some parts of `theme.css` are marked "derived, unverified" because `docs/design-system.md` was extracted from the anthropic.com marketing site, not from a dashboard application, so not every UI need (hover state, heading hierarchy, status colors) has a source equivalent. Those marked parts get discussed before they're treated as final, especially status colors (soil dry, pump running, device offline), since the source's pure two-color scheme doesn't cover that need yet.

Component references in use:

| Need | Source | Component |
|---|---|---|
| Main dashboard layout | shadcn/ui blocks | `dashboard-01` |
| Navigation sidebar | shadcn/ui blocks | `sidebar-07` |
| Login page | shadcn/ui blocks | `login-03` |
| Sensor data charts (temperature, humidity history, etc.) | shadcn/ui charts | shadcn's built-in chart component (built on Recharts) |
| Team profile card ("Team" page) | reactbits.dev | `profile-card` |
| Mobile navigation (hamburger menu) | reactbits.dev | `staggered-menu` |
| Primary action button (e.g. pump ON/OFF toggle) | reactbits.dev | `specular-button` |

Usage rules:

- shadcn/ui blocks serve as a starting point, restyled to match `theme.css`, never left with shadcn's default colors.
- reactbits.dev components stay limited to elements that genuinely need an interactive or animated touch (profile card, mobile menu, primary button). No additional reactbits.dev animation component gets added beyond these three without discussion, to keep the dashboard from becoming animation-heavy and to preserve the "minimal" direction set in `theme.css`.
- Many reactbits.dev components rely on color or glow as part of their visual effect (the glow in `profile-card`, the specular effect in `specular-button`). Since `theme.css` is now monochrome with no accent color, those effects get toned down to black/white/gray (opacity, brightness), never introducing a new color outside `theme.css` just to "make it look good."
- Sensor history charts use shadcn/ui's chart component, not Tremor, to keep the chart visuals consistent with the rest of the shadcn-based dashboard.
- Before pulling in a new component from reactbits.dev or shadcn/ui, check whether a base shadcn/ui component already in the project (button, card, badge, etc.) already covers the need.

## 4. Coding Rules

- Production code, including comments and variable names, is written in English.
- Discussion and explanations may be written in Indonesian. Commit messages must be written in English.
- No placeholder or guessed code lands in the main branch. Code committed to `main` reflects the final implementation, not a draft.
- Every route handler in `apps/api` handles errors explicitly. No exception bubbles up uncaught.
- No new dependency gets added without a stated reason in the commit message or PR description.
- Folder structure follows a monorepo pattern, cleanly split between `apps/web` and `apps/api`, with no Next.js or backend config files cluttering the repo root. Baseline structure in use:

  ```
  sirami/
    README.md
    CLAUDE.md
    package.json          # root workspace, holds no application dependencies
    docs/
      design-system.md    # official design rationale (source for theme.css tokens)
    apps/
      web/                # frontend
        src/
          app/
            (dashboard)/
              page.tsx
              layout.tsx
            (auth)/
              login/
                page.tsx
          components/
            ui/            # base shadcn/ui components, never edited by hand outside the generator
            dashboard/      # dashboard-specific components (chart, status card, etc.)
            layout/         # sidebar, navbar, language switcher
          lib/
            api/            # fetch client for apps/api
            supabase/       # supabase client for Realtime subscription
            i18n/           # i18n config and translation files
            utils/          # pure utility functions, no React dependency
          types/
            sensor.ts
            device.ts
          styles/
            theme.css
      api/                 # backend
        src/
          index.ts          # entry point, sets up the Hono app and CORS middleware
          routes/
            sensor.ts
            control.ts
          lib/
            supabase/       # supabase client for queries and inserts
          types/
            sensor.ts
            device.ts
  ```

  Any new folder outside this structure gets discussed first. A file holding a single small function doesn't get its own folder; it goes in the relevant file under `lib/utils/`. Shared types (`sensor.ts`, `device.ts`) may look duplicated across `apps/web/src/types` and `apps/api/src/types` at this stage, since the two apps don't share a `shared` package yet. Building a `shared` package to remove that duplication gets discussed first if it feels needed, rather than built upfront as anticipation.
- Database table and column names use `snake_case`. TypeScript variable and function names use `camelCase`.
- Code file names never include the project name ("Sirami") as part of the file name. Wrong: `Sirami.index.ts`. Right: `index.ts`.
- Multi-word file names, function names, and variable names never use a hyphen (`-`). Use `camelCase`. Wrong: `looping-manual.ts`, `looping-Manual`. Right: `loopingManual.ts`, `loopingManual`.
- Before adding a new abstraction (helper, wrapper, custom hook), confirm it serves more than one call site. No abstraction gets built for a single use.
- Every user-facing string (labels, status text, error messages, chart titles) comes from a translation file (Indonesian and English), never hardcoded directly in a component. The project picks one i18n library at the start (e.g. `next-intl`) and uses it consistently across every page.

## 5. Git Workflow

- The repo stays private with a limited set of contributors (2-3 people).
- Work happens on feature branches (`feature/feature-name`), never directly on `main`.
- A Pull Request opens before merging to `main`, reviewed by at least one other team member.
- Commit messages are written in English, stating what changed and why, with no opening throat-clearing like "This commit covers" or "Made changes to". Messages follow the `/stop-slop` skill style: active voice, no filler words ("just", "simply", "basically" and similar), no em dash, straight to the point.
  - Wrong: "Made some changes to the dashboard part which is actually pretty important for performance."
  - Right: "Fix realtime query in dashboard, previously refetched every 2 seconds."
- No footer or co-author line mentions Claude or Anthropic in the commit message (examples that never appear: "🤖 Generated with Claude Code" or "Co-Authored-By: Claude <noreply@anthropic.com>"). A commit message ends after explaining the change, with no tool attribution appended.

## 6. PRD (Product Requirements Document)

### 6.1 Target Users
Students or home plant owners who want to monitor their plants remotely and trigger watering without going to the plant's location.

### 6.2 Must-Have Features
- Real-time data cards: temperature, humidity, soil moisture, light.
- A summary status: "Soil Dry, Needs Watering" or "Condition Good."
- Historical data chart (daily).
- Manual pump ON/OFF control button.
- Device status indicator: online or offline.
- Two-language support (Indonesian and English) across the entire dashboard, including chart labels and status messages.

### 6.3 Nice-to-Have Features
- Auto/Manual mode for the pump.
- User-adjustable soil moisture threshold.
- Activity log (when the pump turned on/off).
- Dashboard dark mode.

### 6.4 Out of Scope
- Multi-user support with different roles.
- Water-need prediction through machine learning.
- Integration with an external AI assistant (OpenClaw or similar).
- A water-level sensor in the reservoir (unless added as new hardware in a later phase).

## 7. Milestones

| Phase | Target | Definition of Done |
|---|---|---|
| Phase 1: Setup | Next.js and Supabase projects ready, table schema created | `sensor_data` and `device_status` can be written to and read through the Supabase client |
| Phase 2: Monitoring | Dashboard shows real-time sensor data | Data submitted through the API appears on the dashboard without a manual refresh |
| Phase 3: Control | ON/OFF button works | Clicking the button updates `device_status` in the database and reflects in the UI |
| Phase 4: History | Historical data chart renders | The chart shows at least the last 24 hours of data |
| Phase 5: Polish | UI is clean, responsive, presentation-ready | The dashboard opens correctly on both phone and desktop |

Phases run in order. The next phase does not start before the previous phase's Definition of Done is met.

## 8. Scope Guardrails (Anti-Over-Engineering)

Before adding anything not listed under Must-Have Features or Milestones, ask the project owner first. The following rules apply until the project passes Phase 5:

- No new library replaces a library already chosen in Section 3, unless the current library genuinely cannot meet the need.
- No custom authentication system gets built. If login is needed, use Supabase Auth as-is.
- No third app gets added beyond `apps/web` and `apps/api` without discussion. A new need first tries to fit into one of these two apps.
- No AI or complex automation feature gets added before the core features (monitoring and manual control) are complete and stable.
- No large refactor happens without a concrete reason (a bug, a clear new feature need). A refactor done purely to "look cleaner" waits until the project ships.

## 9. Ownership and Decisions

Final architecture and scope decisions rest with Najmi. Changes to the rules in this document get recorded in a separate commit with a message explaining the reason for the change.

`docs/design-system.md` is the official design rationale document (as of September 19, 2026, replacing the earlier "warm editorial" draft direction). `theme.css` is that document's CSS variable implementation and the file the code actually reads. When a design change happens: `docs/design-system.md` gets updated first (if the rationale itself changes), then `theme.css` gets adjusted to match, then components adjust to `theme.css`. No component changes a color directly, skipping this order.

**Architecture decision note:** as of September 19, 2026, the frontend and backend split into two applications (`apps/web` and `apps/api`) inside one monorepo, replacing the original plan of one Next.js app with built-in API Routes. Najmi keeps the reasoning behind this split outside this document, for use in a report if needed.
