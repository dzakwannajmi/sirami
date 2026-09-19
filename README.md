# Sirami

Sistem monitoring dan kontrol penyiraman tanaman berbasis IoT.

## Struktur

- `apps/web` — dashboard Next.js (frontend)
- `apps/api` — backend Hono, menerima data sensor dari ESP32 dan melayani `apps/web`
- `CLAUDE.md` — aturan kerja, tech stack, dan batasan proyek

## Setup

npm install
npm run dev --workspace apps/web
npm run dev --workspace apps/api


Lihat `CLAUDE.md` untuk detail arsitektur dan aturan kontribusi.
