const { rateLimit } = require('express-rate-limit');
const { gagal } = require('../utils/respon');

// Maksimal 5 percobaan login per menit dari satu alamat IP, untuk mencegah tebak kata sandi.
const batasLogin = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => gagal(res, 429, 'Terlalu banyak percobaan login, coba lagi dalam 1 menit'),
});

module.exports = { batasLogin };
