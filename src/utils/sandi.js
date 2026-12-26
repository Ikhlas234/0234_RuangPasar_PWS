// Pembuatan dan pemeriksaan hash kata sandi dengan bcrypt.
const bcrypt = require('bcrypt');

const SALT_ROUNDS = 10;

// Dibandingkan saat akun tidak ditemukan, supaya lama balasan login tetap sama
// dan tidak bisa dipakai menebak email mana yang terdaftar.
const HASH_PENGGANTI = bcrypt.hashSync('hash-pengganti-tidak-dipakai', SALT_ROUNDS);

function buatHash(sandi) {
  return bcrypt.hash(sandi, SALT_ROUNDS);
}

// hash boleh kosong: akun tidak ada, atau akun Google yang tidak punya kata sandi.
async function cocokkanSandi(sandi, hash) {
  const cocok = await bcrypt.compare(sandi, hash || HASH_PENGGANTI);
  return Boolean(hash) && cocok;
}

module.exports = { buatHash, cocokkanSandi };
