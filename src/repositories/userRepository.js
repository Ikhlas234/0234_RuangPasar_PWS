// Operasi data tabel users.
const { User } = require('../models');
const { syaratCari, urutan } = require('../utils/konten');
const { terjemahkan } = require('./kesalahanData');

function cariById(id_user) {
  return User.findByPk(id_user);
}

// Ikut mengambil hash kata sandi, hanya untuk login.
function cariUntukLogin(email) {
  return User.scope('denganRahasia').findOne({ where: { email } });
}

function cariDanHitung({ q, role, page, limit }) {
  const where = q ? syaratCari(q, ['nama_lengkap', 'email']) : {};
  if (role) where.role = role;
  return User.findAndCountAll({
    where,
    order: urutan('terbaru', 'id_user'),
    limit,
    offset: (page - 1) * limit,
  });
}

function buat(data) {
  return terjemahkan(User.create(data));
}

function ubah(user, data) {
  return terjemahkan(user.update(data));
}

async function hapus(id_user) {
  const jumlah = await terjemahkan(User.destroy({ where: { id_user } }));
  return jumlah > 0;
}

// validate: false karena validasi model memeriksa akun utuh, sedangkan ini hanya satu kolom.
function simpanRefreshToken(id_user, refresh_token_hash) {
  return User.update({ refresh_token_hash }, { where: { id_user }, validate: false });
}

// Mengganti hash lama dengan hash baru dalam satu query. Bila token sudah pernah dipakai atau
// sudah logout, hash-nya tidak cocok sehingga tidak ada baris yang berubah dan hasilnya false.
async function gantiRefreshToken(id_user, hashLama, hashBaru) {
  const [jumlah] = await User.update(
    { refresh_token_hash: hashBaru },
    { where: { id_user, refresh_token_hash: hashLama }, validate: false }
  );
  return jumlah > 0;
}

module.exports = {
  cariById, cariUntukLogin, cariDanHitung, buat, ubah, hapus, simpanRefreshToken, gantiRefreshToken,
};
