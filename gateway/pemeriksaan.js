// Pemeriksaan yang dilakukan gateway sebelum permintaan diteruskan.
const { rateLimit } = require('express-rate-limit');
const { gagal } = require('../src/utils/respon');
const { ambilTokenBearer, bacaToken } = require('../src/utils/token');

// Satu-satunya endpoint yang boleh dibuka tanpa token.
const PUBLIK = ['GET /api/status', 'POST /api/auth/register', 'POST /api/auth/login', 'POST /api/auth/refresh'];

// Membatasi jumlah permintaan per menit dari satu alamat IP.
function batasiPerMenit(limit) {
  return rateLimit({
    windowMs: 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => gagal(res, 429, 'Terlalu banyak permintaan, coba lagi dalam 1 menit'),
  });
}

// Menolak permintaan tanpa token yang sah, sehingga layanan di belakang tidak ikut terbebani.
// Layanan tetap memeriksa ulang token beserta role-nya, karena hanya layanan yang membaca database.
function periksaToken(req, res, next) {
  const { alamat } = req;
  const terbuka = !alamat.startsWith('/api/') || PUBLIK.includes(`${req.method} ${alamat}`);
  if (terbuka) return next();

  const token = ambilTokenBearer(req.headers.authorization);
  if (!token) return gagal(res, 401, 'Token akses tidak ditemukan');
  if (!bacaToken(token, 'access')) return gagal(res, 401, 'Token akses tidak valid atau sudah kedaluwarsa');
  return next();
}

module.exports = { PUBLIK, batasiPerMenit, periksaToken };
