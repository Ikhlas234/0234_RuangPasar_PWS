# RuangPasar API (PWS)

Project akhir Pengembangan Web Service 2026, NIM 0234.

Backend REST API untuk RuangPasar, aplikasi literasi pasar modal dan aset digital bagi mahasiswa dan investor pemula. Dibuat dengan Node.js, Express.js, PostgreSQL, dan Sequelize.

## Cara Menjalankan

Kebutuhan: Node.js 24 dan database PostgreSQL (Supabase).

1. Pasang library: `npm install`
2. Salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL`.
3. Buat tabel: `npm run db:sync`
4. Isi data awal: `npm run db:seed`
5. Jalankan server: `npm start`, lalu buka `http://localhost:3000/api/status`

## Struktur Kode

| Folder | Isi |
|---|---|
| `src/config` | Koneksi database dan daftar kode kategori |
| `src/models` | Model Sequelize dan relasinya |
| `src/controllers` | Logika tiap endpoint |
| `src/routes` | Daftar endpoint |
| `src/middleware` | Penanganan error |
| `src/utils` | Format respons JSON |
| `database` | Skrip pembuat tabel dan data awal |

## Entitas dan Relasi

- `users` 1:N `news_articles` dan `analysis_journals` (ADMIN menulis konten)
- `users` M:N `news_articles` dan `analysis_journals` lewat `bookmarks`
- `users` 1:N `ai_discussions`, yang dapat merujuk satu berita atau jurnal

## Status Fitur

| Fitur | Status |
|---|---|
| Kerangka Express, model, dan relasi | Selesai |
| Autentikasi dan hak akses | Belum |
| Berita pasar | Belum |
| Jurnal analisis | Belum |
| Koleksi bookmark | Belum |
| Riwayat Alya AI | Belum |
| Kelola pengguna (ADMIN) | Belum |
| Dokumentasi Swagger | Belum |
| Deployment Vercel | Belum |
