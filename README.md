# RuangPasar API (PWS)

Project akhir Pengembangan Web Service 2026, NIM 0234.

Backend REST API untuk RuangPasar, aplikasi literasi pasar modal dan aset digital bagi mahasiswa dan investor pemula. Dibuat dengan Node.js, Express.js, PostgreSQL, dan Sequelize.

| Link | Alamat |
|---|---|
| Dokumentasi Swagger | https://0234ruangpasarpws.vercel.app/api-docs |
| Alamat dasar API | https://0234ruangpasarpws.vercel.app/api |
| Status server | https://0234ruangpasarpws.vercel.app/api/status |
| Entity Relationship Diagram (ERD) | [Google Docs](https://docs.google.com/document/d/1srCfO5xwEXLO2cIH3ZKkW-ZJrC8l2NfH5J-0_afr4FA/edit?usp=sharing) |
| Use Case Diagram | [Google Docs](https://docs.google.com/document/d/17RehP30oENVAhMP9iVf5oZng3yNqgMzwIORDsRkrFis/edit?usp=sharing) |

## Cara Menjalankan

Kebutuhan: Node.js 24 dan database PostgreSQL (Supabase).

1. Pasang library: `npm install`
2. Salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL`, `JWT_SECRET`, dan `ANTHROPIC_API_KEY`. Tanpa `ANTHROPIC_API_KEY`, semua fitur tetap jalan kecuali bertanya ke Alya AI.
3. Buat tabel: `npm run db:migrate`
4. Isi data awal: `npm run db:seed`
5. Ganti kata sandi akun ADMIN: `npm run db:sandi`. Wajib sebelum server online, karena kata sandi bawaan data awal bukan rahasia.
6. Jalankan server: `npm start`, lalu buka `http://localhost:3000/api-docs`

## Deployment ke Vercel

1. Di Vercel, pilih **Add New > Project**, lalu import repository ini. Tidak ada pengaturan build yang perlu diubah.
2. Isi environment variable `DATABASE_URL`, `DB_SSL`, `JWT_SECRET`, dan `ANTHROPIC_API_KEY`. Untuk `DATABASE_URL`, pakai port `6543` (transaction pooler Supabase), karena Vercel bisa membuka banyak koneksi sekaligus.
3. Klik **Deploy**. Setiap push ke `main` akan ter-deploy otomatis.

`vercel.json` menempatkan server di Singapura (`sin1`), dekat dengan database Supabase.

## Mencoba API Lewat Swagger

1. Buka [`/api-docs`](https://0234ruangpasarpws.vercel.app/api-docs). Dokumen OpenAPI dalam bentuk JSON ada di `/openapi.json`.
2. Buka `POST /auth/register`, klik **Try it out**, lalu **Execute** untuk membuat akun.
3. Jalankan `POST /auth/login` dengan email dan kata sandi yang sama, lalu salin `access_token` dari respons.
4. Klik **Authorize**, tempel token tanpa kata `Bearer`, klik **Authorize**, lalu **Close**.
5. Coba endpoint lain. Endpoint bertanda (ADMIN) membalas 403 untuk akun USER.

## Mencoba API Lewat Postman

1. Di Postman, klik **Import**, lalu pilih `docs/RuangPasar_PWS.postman_collection.json`.
2. Buka tab **Variables** di koleksi, isi `adminPassword`, lalu simpan. Untuk server online, ganti juga `baseUrl` menjadi `https://0234ruangpasarpws.vercel.app/api`.
3. Jalankan permintaan berurutan dari folder 1. Token dan id tersimpan otomatis.

## Gateway

Gateway adalah program terpisah yang menjadi pintu masuk ke API. Setiap permintaan diperiksa dulu, baru diteruskan.

```text
Client -> Gateway (8080) -> Layanan utama (3000) -> PostgreSQL
                         -> Layanan Alya AI       -> PostgreSQL dan Claude API
```

| Urutan | Pemeriksaan | Bila gagal |
|---|---|---|
| 1 | Paling banyak 100 permintaan per menit dari satu IP, khusus `/api/auth` 20 per menit | 429 |
| 2 | Alamat dikenal | 404 |
| 3 | Header `Authorization` memuat access token yang sah, kecuali status, register, login, dan refresh | 401 |
| 4 | Layanan tujuan menjawab dalam 35 detik | 502 bila mati, 504 bila terlalu lama |

`/api/ai` diteruskan ke layanan Alya AI, sedangkan alamat lain ke layanan utama. Role tetap diperiksa oleh API, karena hanya API yang membaca database.

Cara mencoba di komputer sendiri:

1. Terminal pertama: `npm start`
2. Terminal kedua: `npm run gateway`
3. Buka `http://localhost:8080/api-docs`. Di Postman, ganti `baseUrl` menjadi `http://localhost:8080/api`.

Setiap permintaan tercatat di terminal gateway, misalnya `GET /api/news 200 12ms -> utama`.

Bila Alya AI dijalankan sebagai proses sendiri, isi `URL_LAYANAN_ALYA` dengan alamatnya. Di server, isi `API_HOST=127.0.0.1` supaya API tidak bisa dibuka tanpa melewati gateway.

## Menjalankan Test

Test memakai Jest dan Supertest. Database uji adalah PostgreSQL di memori (PGlite) yang dinyalakan otomatis, jadi test tidak membutuhkan `.env` dan tidak menyentuh database Supabase. Claude API diganti tiruan, sehingga tidak memakai saldo.

| Perintah | Kegunaan |
|---|---|
| `npm test` | Menjalankan semua test |
| `npm run test:unit` | Fungsi dan middleware yang diuji satu per satu |
| `npm run test:integration` | Permintaan HTTP ke semua endpoint dengan database uji |
| `npm run test:coverage` | Semua test beserta persentase kode yang teruji |

Setiap respons di integration test juga dicocokkan dengan dokumen OpenAPI, supaya Swagger selalu sesuai dengan kode.

## Struktur Kode

Setiap permintaan melewati lapisan berikut, dan setiap lapisan hanya memanggil lapisan di bawahnya:

```text
Route -> Middleware -> Controller -> Service -> Repository -> Model -> PostgreSQL
```

| Lapisan | Tugas | Contoh pada login |
|---|---|---|
| Route dan middleware | Mencocokkan alamat, memeriksa token, dan memvalidasi input | Email harus berformat benar |
| Controller | Membaca request dan mengirim respons JSON | Membalas 200 dengan pesan "Login berhasil" |
| Service | Menjalankan aturan aplikasi | Mencocokkan kata sandi dan membuat token |
| Repository | Membaca dan menulis data | Mencari akun berdasarkan email |

| Folder | Isi |
|---|---|
| `gateway` | Pintu masuk API: batas permintaan, pemeriksaan token, dan penerusan ke layanan |
| `src/config` | Koneksi database dan daftar kode kategori |
| `src/models` | Model Sequelize dan relasinya |
| `src/controllers` | Membaca request dan mengirim respons |
| `src/services` | Aturan aplikasi, tidak bergantung pada Express maupun Sequelize |
| `src/repositories` | Semua query database |
| `src/routes` | Daftar endpoint |
| `src/middleware` | Pemeriksaan token dan role, validasi input, batas login, penanganan error |
| `src/utils` | Format respons JSON, token, kata sandi, pencarian, dan penghubung Claude API |
| `src/docs` | Dokumentasi OpenAPI dan halaman Swagger |
| `database` | Migration, data awal, dan pengganti kata sandi |
| `docs` | Koleksi Postman, gambar ERD, dan gambar Use Case |
| `tests` | Unit test, integration test, dan persiapan database uji |

## Entitas dan Relasi

![ERD RuangPasar](docs/diagram/erd.png)

- `users` 1:N `news_articles` dan `analysis_journals` (ADMIN menulis konten)
- `users` M:N `news_articles` dan `analysis_journals` lewat `bookmarks`
- `users` 1:N `ai_discussions`, yang dapat merujuk satu berita atau jurnal

## Migration

Struktur tabel ditulis di `database/migrations`, satu file untuk setiap tabel. Migration yang sudah dijalankan dicatat di tabel `SequelizeMeta`, jadi tidak dijalankan dua kali.

| Perintah | Kegunaan |
|---|---|
| `npm run db:migrate` | Menjalankan migration yang belum dijalankan. Aman untuk database yang tabelnya sudah ada |
| `npm run db:migrate:status` | Melihat migration yang sudah dan belum dijalankan |
| `npm run db:migrate:undo` | Membatalkan migration terakhir. Ditolak bila tabelnya masih berisi data |

## Use Case

![Use Case RuangPasar](docs/diagram/use_case.png)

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
| GET | `/ai/discussions` | Login | Daftar dan pencarian riwayat Alya AI milik sendiri |
| GET | `/ai/discussions/:id` | Login | Detail riwayat |
| POST | `/ai/discussions` | Login | Bertanya ke Alya AI, maksimal 20 per jam |
| PUT | `/ai/discussions/:id` | Login | Mengubah judul dan catatan pribadi |
| DELETE | `/ai/discussions/:id` | Login | Menghapus riwayat |

Access token berlaku 15 menit dan dikirim lewat header `Authorization: Bearer <access_token>`. Refresh token berlaku 7 hari dan hanya bisa dipakai sekali.

Parameter daftar, semuanya opsional:

| Parameter | Isi |
|---|---|
| `q` | Kata kunci. Berita dan jurnal: judul, ringkasan, isi. Bookmark: judul dan catatan. Pengguna: nama dan email. Alya AI: judul, pertanyaan, dan jawaban |
| `category` | Khusus berita dan jurnal: kode kategori, misalnya `SAHAM_IDX` |
| `sort` | Khusus berita dan jurnal: `terbaru` (bawaan), `terlama`, atau `tersingkat` |
| `page`, `limit` | Nomor halaman dan jumlah item, bawaan 1 dan 20, maksimal 100 item |
| `for_you` | Khusus berita: `true` untuk menampilkan kategori minat pengguna |
| `edition` | Khusus jurnal: `PAGI`, `SIANG`, atau `SORE` |
| `type` | Khusus bookmark: `news` atau `journal` |
| `role` | Khusus pengguna: `USER` atau `ADMIN` |
| `mode` | Khusus riwayat Alya AI: `TANYA` atau `RINGKAS` |

## Status Fitur

| Fitur | Status |
|---|---|
| Kerangka Express, model, dan relasi | Selesai |
| Autentikasi dan hak akses | Selesai |
| Berita pasar | Selesai |
| Jurnal analisis | Selesai |
| Koleksi bookmark | Selesai |
| Riwayat Alya AI | Selesai |
| Kelola pengguna (ADMIN) | Selesai |
| Dokumentasi Swagger | Selesai |
| Deployment Vercel | Selesai |
| Unit test dan integration test | Selesai |
| Pemisahan service dan repository | Selesai |
| Migration database | Selesai |
| Gateway | Selesai |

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
| Aturan id konten dan catatan untuk bookmark dan Alya AI | [96371aa](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/96371aa) |
| Penghubung Claude API untuk Alya AI | [55e5ce6](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/55e5ce6) |
| Endpoint bertanya ke Alya AI | [fcdb1ba](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/fcdb1ba) |
| Endpoint riwayat Alya AI | [f247410](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/f247410) |
| Skema data dan respons OpenAPI | [3137589](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/3137589) |
| Dokumentasi OpenAPI untuk semua endpoint | [cf7935f](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/cf7935f) |
| Halaman Swagger UI | [1e9227e](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/1e9227e) |
| Alamat utama diarahkan ke Swagger | [bd7e006](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/bd7e006) |
| Koleksi Postman untuk semua endpoint | [88d1504](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/88d1504) |
| Skrip ganti kata sandi akun | [f68fbc5](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/f68fbc5) |
| Pengaturan region Vercel dan cara deployment | [2daaf3d](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/2daaf3d) |
| Pemeriksaan bentuk DATABASE_URL sebelum koneksi | [16f5155](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/16f5155) |
| Diagram ERD dan Use Case | [4cfe2a7](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/4cfe2a7) |
| Jest, Supertest, dan database uji di memori | [ce8bc38](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/ce8bc38) |
| Alat bantu test dan pencocokan respons dengan OpenAPI | [8332e51](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/8332e51) |
| Unit test token JWT dan hak akses | [c21bfff](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/c21bfff) |
| Unit test pencarian, respons, model, koneksi database, dan Alya AI | [c537b47](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/c537b47) |
| Integration test autentikasi dan perlindungan endpoint | [1c1dabf](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/1c1dabf) |
| Integration test berita, jurnal, dan bookmark | [8f1a971](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/8f1a971) |
| Integration test kelola pengguna dan Alya AI | [79d3428](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/79d3428) |
| Sequelize-cli dan alat bantu migration | [e4fad66](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/e4fad66) |
| Migration untuk lima tabel, menggantikan db:sync | [3f6550b](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/3f6550b) |
| Repository pengguna dan penerjemah error database | [af111c1](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/af111c1) |
| Repository berita, jurnal, bookmark, dan riwayat Alya AI | [81f3f71](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/81f3f71) |
| KesalahanApi dan alat bantu hash kata sandi | [8696f95](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/8696f95) |
| Service akun, login, dan token | [4da62d7](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/4da62d7) |
| Service berita dan jurnal | [5e2df13](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/5e2df13) |
| Service bookmark dan Alya AI | [ae25ff6](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/ae25ff6) |
| Test service, migration, dan pembagian lapisan | [a3da45a](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/a3da45a) |
| Pembacaan token Bearer yang dipakai API dan gateway | [f6bf3cf](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/f6bf3cf) |
| Daftar layanan dan penerus permintaan di gateway | [f6b7d70](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/f6b7d70) |
| Batas permintaan dan pemeriksaan token di gateway | [e97a356](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/e97a356) |
| Perintah gateway dan pesan jelas saat port terpakai | [f0c0263](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/f0c0263) |
| IP asli pengunjung di balik gateway | [1883c17](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/1883c17) |
| Test gateway dari client sampai database | [962337a](https://github.com/Ikhlas234/0234_RuangPasar_PWS/commit/962337a) |
