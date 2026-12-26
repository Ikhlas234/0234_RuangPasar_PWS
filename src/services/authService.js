// Aturan pendaftaran, login, dan token.
const userRepository = require('../repositories/userRepository');
const userService = require('./userService');
const { KesalahanApi } = require('../utils/kesalahan');
const { cocokkanSandi } = require('../utils/sandi');
const { buatPasanganToken, bacaToken, hashToken } = require('../utils/token');

// Data akun yang boleh dikirim ke client, tanpa hash kata sandi dan token.
function formatAkun({ id_user, nama_lengkap, email, role, interests }) {
  return { id_user, nama_lengkap, email, role, interests };
}

// role selalu USER dan tidak pernah diambil dari data yang dikirim client.
async function register({ nama_lengkap, email, password, interests }) {
  return formatAkun(await userService.buat({ nama_lengkap, email, password, interests, role: 'USER' }));
}

async function login({ email, password }) {
  const user = await userRepository.cariUntukLogin(email);
  if (!(await cocokkanSandi(password, user?.password_hash))) {
    throw new KesalahanApi(401, 'Email atau kata sandi salah');
  }
  const { access_token, refresh_token, refresh_token_hash } = buatPasanganToken(user.id_user);
  await userRepository.simpanRefreshToken(user.id_user, refresh_token_hash);
  return { access_token, refresh_token, user: formatAkun(user) };
}

// Setiap refresh token hanya bisa dipakai sekali, lalu diganti dengan yang baru.
async function perbaruiToken(tokenLama) {
  const id_user = bacaToken(tokenLama, 'refresh');
  if (!id_user) throw new KesalahanApi(401, 'Refresh token tidak valid atau sudah kedaluwarsa');

  const { access_token, refresh_token, refresh_token_hash } = buatPasanganToken(id_user);
  const berhasil = await userRepository.gantiRefreshToken(id_user, hashToken(tokenLama), refresh_token_hash);
  if (!berhasil) throw new KesalahanApi(401, 'Refresh token tidak valid atau sudah dipakai');
  return { access_token, refresh_token };
}

function logout(id_user) {
  return userRepository.simpanRefreshToken(id_user, null);
}

// Akun dan role dibaca dari database, bukan dari isi token, supaya akun yang dihapus
// atau role yang diubah langsung berlaku tanpa menunggu token kedaluwarsa.
// Hasilnya null bila token tidak valid atau akunnya sudah tidak ada.
async function cariPemilikToken(access_token) {
  const id_user = bacaToken(access_token, 'access');
  return id_user ? userRepository.cariById(id_user) : null;
}

module.exports = { register, login, perbaruiToken, logout, cariPemilikToken };
