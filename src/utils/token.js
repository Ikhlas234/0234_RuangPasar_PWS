// Penerbitan dan pemeriksaan JWT: access token 15 menit, refresh token 7 hari.
require('dotenv').config({ quiet: true });
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET;
if (!SECRET || SECRET.length < 32) {
  throw new Error('JWT_SECRET di file .env wajib diisi minimal 32 karakter');
}

const ALGORITMA = 'HS256';

// Refresh token hanya disimpan sebagai hash, supaya isi database tidak bisa dipakai untuk login.
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function buatPasanganToken(id_user) {
  const sub = String(id_user);
  const access_token = jwt.sign({ sub, typ: 'access' }, SECRET, {
    algorithm: ALGORITMA,
    expiresIn: '15m',
  });
  // jwtid acak membuat setiap refresh token berbeda walaupun dibuat di detik yang sama.
  const refresh_token = jwt.sign({ sub, typ: 'refresh' }, SECRET, {
    algorithm: ALGORITMA,
    expiresIn: '7d',
    jwtid: crypto.randomUUID(),
  });
  return { access_token, refresh_token, refresh_token_hash: hashToken(refresh_token) };
}

// jenis = 'access' atau 'refresh'. Keduanya tidak bisa saling menggantikan.
// Mengembalikan id pengguna, atau null bila token tidak valid.
function bacaToken(token, jenis) {
  try {
    const isi = jwt.verify(token, SECRET, { algorithms: [ALGORITMA] });
    return isi.typ === jenis ? Number(isi.sub) : null;
  } catch {
    return null;
  }
}

// Mengambil token dari header Authorization: Bearer <token>. Hasilnya null bila bentuknya salah.
function ambilTokenBearer(authorization = '') {
  const [skema, token] = authorization.split(' ');
  return skema === 'Bearer' && token ? token : null;
}

module.exports = { buatPasanganToken, bacaToken, hashToken, ambilTokenBearer };
