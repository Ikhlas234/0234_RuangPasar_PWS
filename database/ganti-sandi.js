// Mengganti kata sandi satu akun: npm run db:sandi
// Kata sandi diketik langsung di terminal, tidak ditampilkan, dan hanya hash-nya yang disimpan.
const readline = require('readline');
const { Writable } = require('stream');
const bcrypt = require('bcrypt');
const { sequelize, User } = require('../src/models');
const { SALT_ROUNDS } = require('../src/controllers/authController');

// Layar selalu senyap kecuali saat pertanyaan biasa, supaya kata sandi tidak pernah terlihat.
let senyap = true;
const layar = new Writable({
  write(potongan, _encoding, selesai) {
    if (!senyap) process.stdout.write(potongan);
    selesai();
  },
});
const terminal = readline.createInterface({ input: process.stdin, output: layar, terminal: process.stdin.isTTY });

function tanya(pertanyaan, rahasia = false) {
  return new Promise((selesai, batal) => {
    const berhenti = () => batal(new Error('dibatalkan'));
    terminal.once('close', berhenti);
    if (rahasia) process.stdout.write(pertanyaan);
    senyap = rahasia;
    terminal.question(rahasia ? '' : pertanyaan, (jawaban) => {
      terminal.off('close', berhenti);
      senyap = true;
      if (rahasia) process.stdout.write('\n');
      selesai(jawaban);
    });
  });
}

// Syaratnya sama dengan saat mendaftar.
function periksa(sandi) {
  if (sandi.length < 8 || !/[A-Za-z]/.test(sandi) || !/[0-9]/.test(sandi)) {
    throw new Error('kata sandi minimal 8 karakter serta berisi huruf dan angka');
  }
}

async function jalankan() {
  const email = (await tanya('Email akun: ')).trim().toLowerCase();
  const user = await User.scope('denganRahasia').findOne({ where: { email } });
  if (!user) throw new Error('email tidak ditemukan');
  console.log(`Akun: ${user.nama_lengkap} (${user.role})`);

  const sandi = await tanya('Kata sandi baru (tidak terlihat saat diketik): ', true);
  periksa(sandi);
  if (user.password_hash && (await bcrypt.compare(sandi, user.password_hash))) {
    throw new Error('kata sandi baru harus berbeda dari yang lama');
  }
  if ((await tanya('Ulangi kata sandi baru: ', true)) !== sandi) {
    throw new Error('kedua kata sandi tidak sama');
  }

  // Refresh token lama ikut dibatalkan, jadi perangkat yang masih masuk harus login ulang.
  await user.update({ password_hash: await bcrypt.hash(sandi, SALT_ROUNDS), refresh_token_hash: null });
  console.log('Kata sandi berhasil diganti.');
}

jalankan()
  .catch((err) => {
    console.error(`Gagal mengganti kata sandi: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => {
    terminal.close();
    return sequelize.close();
  });
