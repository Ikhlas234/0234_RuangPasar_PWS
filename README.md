# RuangPasar API (PWS)

Project akhir Pengembangan Web Service 2026, NIM 0234.

Backend REST API untuk RuangPasar, aplikasi literasi pasar modal dan aset digital bagi mahasiswa dan investor pemula. Dibuat dengan Node.js, Express.js, PostgreSQL, dan Sequelize.

## Cara Menjalankan

Kebutuhan: Node.js 24 dan database PostgreSQL (Supabase).

1. Pasang library: `npm install`
2. Salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL` dan `JWT_SECRET`.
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
| `src/middleware` | Pemeriksaan token dan role, validasi input, batas login, penanganan error |
| `src/utils` | Format respons JSON dan pembuatan token |
| `database` | Skrip pembuat tabel dan data awal |

## Entitas dan Relasi

- `users` 1:N `news_articles` dan `analysis_journals` (ADMIN menulis konten)
- `users` M:N `news_articles` dan `analysis_journals` lewat `bookmarks`
- `users` 1:N `ai_discussions`, yang dapat merujuk satu berita atau jurnal

## Endpoint

Semua alamat diawali `/api`. Respons berbentuk `{ success, message, data, meta?, errors? }`.

| Method | Alamat | Akses | Kegunaan |
|---|---|---|---|
| GET | `/status` | Publik | Memeriksa server dan database |
| POST | `/auth/register` | Publik | Mendaftar sebagai USER |
| POST | `/auth/login` | Publik | Masuk, maksimal 5 percobaan per menit |
| POST | `/auth/refresh` | Publik | Menukar refresh token dengan pasangan token baru |
| POST | `/auth/logout` | Login | Membatalkan refresh token |
| GET | `/news` | Login | Daftar dan pencarian berita |
| GET | `/news/:id` | Login | Detail berita |
| POST | `/news` | ADMIN | Menambah berita |
| PUT | `/news/:id` | ADMIN | Mengubah berita |
| DELETE | `/news/:id` | ADMIN | Menghapus berita |
| GET | `/journals` | Login | Daftar dan pencarian jurnal |
| GET | `/journals/:id` | Login | Detail jurnal |
| POST | `/journals` | ADMIN | Menambah jurnal |
| PUT | `/journals/:id` | ADMIN | Mengubah jurnal |
| DELETE | `/journals/:id` | ADMIN | Menghapus jurnal |
| GET | `/bookmarks` | Login | Daftar dan pencarian bookmark milik sendiri |
| GET | `/bookmarks/:id` | Login | Detail bookmark |
| POST | `/bookmarks` | Login | Menyimpan satu berita atau jurnal |
| PUT | `/bookmarks/:id` | Login | Mengubah catatan pribadi |
| DELETE | `/bookmarks/:id` | Login | Menghapus bookmark |
| GET | `/users` | ADMIN | Daftar dan pencarian pengguna |
| GET | `/users/:id` | ADMIN | Detail pengguna |
| POST | `/users` | ADMIN | Menambah pengguna |
| PUT | `/users/:id` | ADMIN | Mengubah nama, email, role, dan minat |
| DELETE | `/users/:id` | ADMIN | Menghapus pengguna |

Access token berlaku 15 menit dan dikirim lewat header `Authorization: Bearer <access_token>`. Refresh token berlaku 7 hari dan hanya bisa dipakai sekali.

Parameter daftar, semuanya opsional:

| Parameter | Isi |
|---|---|
| `q` | Kata kunci. Berita dan jurnal: judul, ringkasan, isi. Bookmark: judul dan catatan. Pengguna: nama dan email |
| `category` | Khusus berita dan jurnal: kode kategori, misalnya `SAHAM_IDX` |
| `sort` | Khusus berita dan jurnal: `terbaru` (bawaan), `terlama`, atau `tersingkat` |
| `page`, `limit` | Nomor halaman dan jumlah item, bawaan 1 dan 20, maksimal 100 item |
| `for_you` | Khusus berita: `true` untuk menampilkan kategori minat pengguna |
| `edition` | Khusus jurnal: `PAGI`, `SIANG`, atau `SORE` |
| `type` | Khusus bookmark: `news` atau `journal` |
| `role` | Khusus pengguna: `USER` atau `ADMIN` |

## Status Fitur

| Fitur | Status |
|---|---|
| Kerangka Express, model, dan relasi | Selesai |
| Autentikasi dan hak akses | Selesai |
| Berita pasar | Selesai |
| Jurnal analisis | Selesai |
| Koleksi bookmark | Selesai |
| Riwayat Alya AI | Belum |
| Kelola pengguna (ADMIN) | Selesai |
| Dokumentasi Swagger | Belum |
| Deployment Vercel | Belum |

## Progress Mingguan

### Minggu 1 (21 – 27 Desember 2026)

| Pekerjaan | Commit |
|---|---|
| Konfigurasi project dan koneksi database Supabase | [1843c3a](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/1843c3a) |
| Model Sequelize dan relasi 5 tabel | [db001fa](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/db001fa) |
| Kerangka Express, endpoint status, dan penanganan error | [0797b37](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/0797b37) |
| Skrip pembuatan tabel dan data awal | [30dc3e0](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/30dc3e0) |
| Token JWT, hak akses berdasarkan role, dan validasi input | [90606fb](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/90606fb) |
| Endpoint register, login, refresh token, dan logout | [261399b](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/261399b) |
| Validasi dan alat bantu pencarian konten | [ac3d0e9](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/ac3d0e9) |
| Endpoint CRUD dan pencarian berita | [89c632e](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/89c632e) |
| Endpoint CRUD dan pencarian jurnal | [e740ef4](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/e740ef4) |
| Aturan daftar dan pencarian untuk semua fitur | [cc1861a](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/cc1861a) |
| Endpoint daftar, pencarian, dan detail bookmark | [4ec3008](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/4ec3008) |
| Endpoint simpan, ubah catatan, dan hapus bookmark | [c6961d1](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/c6961d1) |
| Endpoint daftar, pencarian, dan detail pengguna | [9f8c96e](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/9f8c96e) |
| Endpoint tambah, ubah, dan hapus pengguna | [ebb0d03](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/ebb0d03) |
