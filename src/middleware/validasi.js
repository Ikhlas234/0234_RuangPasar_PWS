// Aturan validasi yang dipakai bersama oleh semua route.
const { body, query, validationResult } = require('express-validator');
const { gagal } = require('../utils/respon');
const { KATEGORI_MINAT } = require('../config/kategori');
const { PILIHAN_SORT } = require('../utils/konten');

// Kolom teks wajib bertipe string. Tanpa ini, array seperti ["a@b.com"] bisa lolos
// karena express-validator memeriksa isi array satu per satu.
// Karakter kosong \0 ditolak karena tidak bisa disimpan di PostgreSQL.
function teks(field, label) {
  return body(field)
    .custom((v) => typeof v === 'string' && !v.includes('\0'))
    .withMessage(`${label} harus berupa teks`)
    .bail();
}

function cekNama() {
  return teks('nama_lengkap', 'Nama lengkap')
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage('Nama lengkap harus 3–100 karakter');
}

function cekEmail() {
  return teks('email', 'Email')
    .trim()
    .isEmail()
    .withMessage('Format email tidak valid')
    .isLength({ max: 150 })
    .withMessage('Email maksimal 150 karakter')
    .toLowerCase();
}

function cekKataSandi(field, label) {
  return teks(field, label)
    .isLength({ min: 8 })
    .withMessage(`${label} minimal 8 karakter`)
    .matches(/[A-Za-z]/)
    .withMessage(`${label} harus berisi huruf`)
    .matches(/[0-9]/)
    .withMessage(`${label} harus berisi angka`);
}

function cekMinat() {
  return [
    body('interests').isArray({ min: 1 }).withMessage('Pilih minimal satu kategori minat'),
    // Bukan isIn(), karena isIn() meloloskan array di dalam array seperti [["EDUKASI"]].
    body('interests.*').custom((v) => KATEGORI_MINAT.includes(v)).withMessage('Kategori minat tidak dikenal'),
  ];
}

// Kolom opsional: tidak dikirim, null, atau teks kosong disimpan sebagai NULL.
function teksOpsional(field, label, max) {
  return body(field)
    .customSanitizer((v) => (v === undefined || (typeof v === 'string' && v.trim() === '') ? null : v))
    .optional({ values: 'null' })
    .custom((v) => typeof v === 'string' && !v.includes('\0'))
    .withMessage(`${label} harus berupa teks`)
    .bail()
    .trim()
    .isLength({ max })
    .withMessage(`${label} maksimal ${max} karakter`);
}

function urlOpsional(field, label) {
  return teksOpsional(field, label, 500)
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage(`${label} harus berupa URL http atau https`);
}

// Rujukan ke berita atau jurnal di dalam body: news_id dan journal_id.
function idKonten(field) {
  return body(field)
    .optional({ values: 'null' })
    .custom((v) => Number.isInteger(v) && v > 0 && v <= 2147483647)
    .withMessage(`${field} harus bilangan bulat positif`);
}

// Catatan pribadi di bookmark dan riwayat Alya AI.
function cekCatatan() {
  return teksOpsional('personal_note', 'Catatan', 2000);
}

// Saat mengubah, kolomnya wajib dikirim supaya catatan lama tidak terhapus tanpa sengaja.
function cekUbahCatatan() {
  return [
    body('personal_note').exists().withMessage('personal_note wajib dikirim, isi null untuk mengosongkan'),
    cekCatatan(),
  ];
}

// Kolom form yang sama untuk berita dan jurnal.
function aturanFormKonten(kategori, minimalIsi) {
  return [
    teks('title', 'Judul').trim().isLength({ min: 10, max: 200 }).withMessage('Judul harus 10–200 karakter'),
    teks('category', 'Kategori').isIn(kategori).withMessage('Kategori tidak dikenal'),
    teks('summary', 'Ringkasan')
      .trim()
      .isLength({ min: 20, max: 300 })
      .withMessage('Ringkasan harus 20–300 karakter'),
    teks('content', 'Isi').trim().isLength({ min: minimalIsi }).withMessage(`Isi minimal ${minimalIsi} karakter`),
    body('is_featured')
      .default(false)
      .custom((v) => typeof v === 'boolean')
      .withMessage('is_featured harus bernilai true atau false'),
  ];
}

// Parameter alamat harus satu teks. ?q=a&q=b (menjadi array) ditolak.
function teksQuery(field) {
  return query(field)
    .optional()
    .custom((v) => typeof v === 'string' && !v.includes('\0'))
    .withMessage(`${field} harus berupa satu nilai teks`)
    .bail();
}

// Parameter semua daftar: ?q=&page=&limit=
function aturanDaftar() {
  return [
    teksQuery('q').trim().isLength({ max: 100 }).withMessage('q maksimal 100 karakter'),
    teksQuery('page').isInt({ min: 1, max: 1000000 }).withMessage('page harus bilangan bulat mulai 1'),
    teksQuery('limit').isInt({ min: 1, max: 100 }).withMessage('limit harus bilangan bulat 1–100'),
  ];
}

// Tambahan untuk daftar berita dan jurnal: ?category=&sort=
function aturanDaftarKonten(kategori) {
  return [
    ...aturanDaftar(),
    teksQuery('category').isIn(kategori).withMessage('Kategori tidak dikenal'),
    teksQuery('sort').isIn(PILIHAN_SORT).withMessage(`sort harus salah satu dari: ${PILIHAN_SORT.join(', ')}`),
  ];
}

// Id di alamat, misalnya /news/5. Selain bilangan bulat positif dianggap tidak ada (404),
// termasuk angka yang melebihi batas INTEGER PostgreSQL.
function cekId(pesan404) {
  return (req, res, next) => {
    const { id } = req.params;
    if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647) return gagal(res, 404, pesan404);
    return next();
  };
}

// Dipasang setelah aturan validasi: membalas 400 berisi daftar kolom yang salah.
function cekValidasi(req, res, next) {
  const hasil = validationResult(req);
  if (hasil.isEmpty()) return next();
  const errors = hasil
    .array({ onlyFirstError: true })
    .map((e) => ({ field: e.path, message: e.msg }));
  return gagal(res, 400, 'Data yang dikirim tidak valid', errors);
}

module.exports = {
  teks,
  teksOpsional,
  urlOpsional,
  teksQuery,
  cekNama,
  cekEmail,
  cekKataSandi,
  cekMinat,
  idKonten,
  cekCatatan,
  cekUbahCatatan,
  aturanFormKonten,
  aturanDaftar,
  aturanDaftarKonten,
  cekId,
  cekValidasi,
};
