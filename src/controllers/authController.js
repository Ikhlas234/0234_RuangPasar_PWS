const bcrypt = require('bcrypt');
const { UniqueConstraintError } = require('sequelize');
const { User } = require('../models');
const { buatPasanganToken, bacaToken, hashToken } = require('../utils/token');
const { sukses, gagal } = require('../utils/respon');

const SALT_ROUNDS = 10;

// Dibandingkan saat email tidak ditemukan, supaya lama balasan login tetap sama
// dan tidak bisa dipakai menebak email mana yang terdaftar.
const HASH_PENGGANTI = bcrypt.hashSync('hash-pengganti-tidak-dipakai', SALT_ROUNDS);

// Data akun yang boleh dikirim ke client, tanpa hash kata sandi dan token.
function formatUser({ id_user, nama_lengkap, email, role, interests }) {
  return { id_user, nama_lengkap, email, role, interests };
}

// POST /api/auth/register
async function register(req, res) {
  const { nama_lengkap, email, password, interests } = req.body;

  if (await User.findOne({ where: { email } })) {
    return gagal(res, 409, 'Email sudah terdaftar');
  }
  try {
    // role selalu USER dan tidak pernah diambil dari data yang dikirim client.
    const user = await User.create({
      nama_lengkap,
      email,
      password_hash: await bcrypt.hash(password, SALT_ROUNDS),
      role: 'USER',
      interests: [...new Set(interests)],
    });
    return sukses(res, 201, 'Registrasi berhasil, silakan masuk', formatUser(user));
  } catch (err) {
    // Dua pendaftaran dengan email yang sama di waktu bersamaan.
    if (err instanceof UniqueConstraintError) return gagal(res, 409, 'Email sudah terdaftar');
    throw err;
  }
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.scope('denganRahasia').findOne({ where: { email } });

  const cocok = await bcrypt.compare(password, user?.password_hash || HASH_PENGGANTI);
  if (!user?.password_hash || !cocok) {
    return gagal(res, 401, 'Email atau kata sandi salah');
  }

  const { access_token, refresh_token, refresh_token_hash } = buatPasanganToken(user.id_user);
  await user.update({ refresh_token_hash });
  return sukses(res, 200, 'Login berhasil', { access_token, refresh_token, user: formatUser(user) });
}

// POST /api/auth/refresh
async function refresh(req, res) {
  const lama = req.body.refresh_token;
  const id_user = bacaToken(lama, 'refresh');
  if (!id_user) {
    return gagal(res, 401, 'Refresh token tidak valid atau sudah kedaluwarsa');
  }

  // Rotasi dalam satu query: hash lama diganti hash baru. Bila token sudah pernah dipakai
  // atau sudah logout, hash-nya tidak cocok sehingga tidak ada baris yang berubah.
  const { access_token, refresh_token, refresh_token_hash } = buatPasanganToken(id_user);
  const [jumlah] = await User.update(
    { refresh_token_hash },
    // validate: false karena validasi model memeriksa akun utuh, sedangkan ini hanya satu kolom.
    { where: { id_user, refresh_token_hash: hashToken(lama) }, validate: false }
  );
  if (jumlah === 0) {
    return gagal(res, 401, 'Refresh token tidak valid atau sudah dipakai');
  }
  return sukses(res, 200, 'Token berhasil diperbarui', { access_token, refresh_token });
}

// POST /api/auth/logout
async function logout(req, res) {
  await req.user.update({ refresh_token_hash: null });
  return sukses(res, 200, 'Logout berhasil');
}

module.exports = { register, login, refresh, logout, SALT_ROUNDS };
