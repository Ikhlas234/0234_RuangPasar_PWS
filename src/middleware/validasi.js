// Aturan validasi yang dipakai bersama oleh semua route.
const { body, validationResult } = require('express-validator');
const { gagal } = require('../utils/respon');
const { KATEGORI_MINAT } = require('../config/kategori');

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

// Dipasang setelah aturan validasi: membalas 400 berisi daftar kolom yang salah.
function cekValidasi(req, res, next) {
  const hasil = validationResult(req);
  if (hasil.isEmpty()) return next();
  const errors = hasil
    .array({ onlyFirstError: true })
    .map((e) => ({ field: e.path, message: e.msg }));
  return gagal(res, 400, 'Data yang dikirim tidak valid', errors);
}

module.exports = { teks, cekNama, cekEmail, cekKataSandi, cekMinat, cekValidasi };
