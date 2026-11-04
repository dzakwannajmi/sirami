# Deploy ke Vercel

Panduan men-deploy perubahan `feature/device-command` (endpoint perangkat + halaman LED Lab) ke Vercel. Sirami terdiri dari dua project Vercel terpisah dari repo yang sama:

| Project | Root Directory | Contoh URL |
|---|---|---|
| API (Hono) | `apps/api` | `https://sirami-tawny.vercel.app` |
| Web (Next.js) | `apps/web` | URL project web kamu |

Keduanya memakai satu database Supabase yang sama.

## 1. Jalankan migrasi database dulu

Kode baru membaca tabel `led_control` beserta kolom kecerahannya. Tanpa migrasi, `GET /device/leds` membalas 500 dan halaman LED Lab kosong.

1. Buka Supabase → proyek Sirami → **SQL Editor**.
2. Tempel isi `supabase/migrations/0003_led_control.sql`, lalu **Run**.
3. Tempel isi `supabase/migrations/0004_led_brightness.sql`, lalu **Run** (menambah kolom `led1_brightness` dan `led2_brightness`).
4. Tempel isi `supabase/migrations/0005_led_last_seen.sql`, lalu **Run** (menambah kolom `last_seen_at` untuk status online/offline LED Lab).
5. Cek di **Table Editor**: tabel `led_control` ada dan berisi satu baris (`id = 1`) dengan kolom kecerahan dan `last_seen_at`.

**Urutan penting:** jalankan migrasi `0005` **sebelum** merge. Kode API baru membaca kolom `last_seen_at`, jadi tanpa migrasi `GET /device/leds` membalas 500 dan board kehilangan koneksi.

Kalau muncul error `relation ... is already member of publication`, berarti migrasi pernah dijalankan. Aman, abaikan.

Setelah itu, jalankan `notify pgrst, 'reload schema';` di SQL Editor supaya cache skema Supabase langsung memuat tabel baru.

## 2. Simpan kode ke Git

Sesuai `CLAUDE.md`: kerja di branch fitur, buka Pull Request, minimal satu anggota tim mereview, baru merge ke `main`.

```bash
cd ~/Documents/project/kuliah/sirami
git status                                   # cek file yang berubah
git add apps docs supabase
git commit -m "Add device command endpoints and LED lab page"
git push -u origin feature/device-command
```

Pesan commit ditulis dalam bahasa Inggris, tanpa baris co-author. Jangan ikut meng-commit `logo - light.png` yang belum ter-track, dan jangan commit `apps/web/AGENTS.md` serta `apps/web/CLAUDE.md` yang dibuat otomatis oleh Next.js.

Lalu buka Pull Request dari `feature/device-command` ke `main` di GitHub.

## 3. Coba dulu lewat Preview Deployment (disarankan)

Kalau repo terhubung ke Vercel lewat Git, setiap Pull Request otomatis dibuatkan **Preview Deployment** untuk kedua project. Buka tab **Checks** atau komentar bot Vercel di PR untuk melihat URL-nya, lalu coba sebelum merge.

Catatan untuk preview: URL preview API berbeda dari URL production, dan `WEB_ORIGIN` hanya menerima satu origin. Menguji web preview ke API preview butuh pengaturan env tambahan, jadi cara yang paling praktis adalah langsung merge setelah review lalu cek production (langkah 4).

## 4. Merge dan deploy production

1. Merge Pull Request ke `main`. Vercel otomatis membuat deployment production untuk project API dan Web.
2. Pantau di dashboard Vercel → tiap project → **Deployments**. Tunggu status **Ready**.
3. Kalau salah satu gagal, buka deployment itu → **Build Logs** untuk melihat errornya.

### Environment Variables

Pastikan variabel ini terisi di Vercel (**Project → Settings → Environment Variables**). Setelah mengubah variabel, **redeploy** supaya terbaca.

**Project API**

| Variabel | Isi |
|---|---|
| `SUPABASE_URL` | URL proyek Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | service role key (rahasia, hanya di API) |
| `WEB_ORIGIN` | URL project Web, persis, tanpa garis miring di akhir (mis. `https://nama-web.vercel.app`) |
| `DEVICE_API_KEY` | opsional, kunci untuk perangkat (lihat langkah 6) |

**Project Web**

| Variabel | Isi |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL proyek Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon (publishable) key |
| `NEXT_PUBLIC_API_URL` | URL project API (mis. `https://sirami-tawny.vercel.app`) |

## 5. Verifikasi

```bash
curl https://sirami-tawny.vercel.app/health
# {"status":"ok","supabase":"connected"}

curl https://sirami-tawny.vercel.app/device/leds
# {"led1_on":false,"led2_on":false,"led1_brightness":100,"led2_brightness":100,"effect":"none"}
```

Lalu buka URL project Web, login sebagai admin, dan masuk ke menu **LED Lab** (ikon bohlam di sidebar). Tekan saklar LED 1 dan pilih efek. Kalau sebelumnya halaman hanya jalan di `localhost`, ini yang membuktikan versi production-nya juga jalan.

## 6. Arahkan board ke API di Vercel

Setelah API production punya endpoint baru, board tidak lagi butuh laptop atau hotspot, cukup WiFi dengan internet.

Di `include/secrets.h` (repo `esp8266-project`):

```c
#define SIRAMI_API_URL "https://sirami-tawny.vercel.app"
```

Upload ulang (`pio run -e sirami_leds -t upload`).

Kalau mau mengunci perangkat: isi `DEVICE_API_KEY` di project API (Vercel), redeploy, lalu isi `SIRAMI_DEVICE_KEY` di `secrets.h` dengan nilai yang **sama**. Dua-duanya harus diisi sekaligus, kalau tidak, API membalas 401. Perlu diingat bahwa `POST /sensor` juga ikut terkunci kalau variabel ini diisi, jadi firmware ESP32 lama yang mengirim data sensor harus ikut diperbarui.

## Alternatif: lewat Vercel CLI

```bash
npm i -g vercel
cd apps/api && vercel link && vercel deploy          # preview
cd ../web   && vercel link && vercel deploy
vercel deploy --prod                                  # production, jalankan di tiap folder
```

## Catatan

- **Frekuensi polling:** board meminta data ke API tiap 2 detik selama menyala. Setiap permintaan menghitung sebagai satu pemanggilan fungsi di Vercel, jadi cabut board kalau tidak dipakai dan cek kuota di dashboard Vercel (**Usage**).
- **Cold start:** setelah lama sepi, permintaan pertama bisa lambat beberapa detik. Wajar di serverless.
- **Dashboard lokal ke API Vercel:** `localhost:3000` ke API Vercel diblokir CORS karena `WEB_ORIGIN` hanya berisi URL project Web. Saat mengembangkan lokal, arahkan `NEXT_PUBLIC_API_URL` di `apps/web/.env.local` ke `http://localhost:3001`.

## Troubleshooting

| Gejala | Penyebab dan solusi |
|---|---|
| Tombol di dashboard Vercel tidak bereaksi / error CORS di konsol browser | `WEB_ORIGIN` di project API tidak sama persis dengan URL Web. Perbaiki, lalu redeploy API |
| LED Lab kosong atau `GET /device/leds` membalas 500 | Migrasi `0003` belum dijalankan, atau jalankan `notify pgrst, 'reload schema';` |
| Board `HTTP 401` | `SIRAMI_DEVICE_KEY` tidak sama dengan `DEVICE_API_KEY` di Vercel |
| Board `HTTP -1` | Board tidak punya internet, atau `SIRAMI_API_URL` salah (harus `https://`, tanpa garis miring di akhir) |
| Perubahan env var tidak terasa | Variabel baru hanya terbaca setelah **redeploy** |
| Build Vercel gagal | Buka **Build Logs** deployment-nya. Riwayat kegagalan build sebelumnya ada di `docs/progress/project-status.md` (Fase 6) |
