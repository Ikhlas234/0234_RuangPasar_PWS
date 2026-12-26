// Mengisi data awal: npm run db:seed (jalankan setelah db:migrate)
// Berita dan jurnal adalah contoh untuk demo, bukan berita sungguhan.
const { sequelize, User, NewsArticle, AnalysisJournal } = require('../src/models');
const akun = require('./data/akun.json');
const berita = require('./data/berita.json');
const jurnal = require('./data/jurnal.json');

// umur_menit membuat waktu terbit selalu relatif terhadap saat seed dijalankan.
function siapkanKonten(daftar, created_by) {
  return daftar.map(({ umur_menit, ...isi }) => {
    const waktu = new Date(Date.now() - umur_menit * 60 * 1000);
    return { ...isi, created_by, created_at: waktu, updated_at: waktu };
  });
}

async function jalankan() {
  if ((await User.count()) > 0) {
    console.log('Data awal dilewati karena tabel users sudah berisi data.');
    return;
  }
  await sequelize.transaction(async (transaction) => {
    const opsi = { transaction, validate: true };
    const pengguna = await User.bulkCreate(akun, opsi);
    const admin = pengguna.find((u) => u.role === 'ADMIN');
    await NewsArticle.bulkCreate(siapkanKonten(berita, admin.id_user), opsi);
    await AnalysisJournal.bulkCreate(siapkanKonten(jurnal, admin.id_user), opsi);
  });
  console.log(`Data awal masuk: ${akun.length} akun, ${berita.length} berita, ${jurnal.length} jurnal.`);
}

jalankan()
  .catch((err) => {
    console.error(`Gagal mengisi data awal: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
