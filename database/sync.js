// Membuat tabel dari model Sequelize: npm run db:sync
// Aman dijalankan ulang: tabel yang sudah ada tidak dihapus dan tidak diubah.
const { sequelize } = require('../src/models');

// Aturan yang tidak dibuat otomatis oleh sequelize.sync().
const ATURAN_CHECK = [
  ['users', 'users_role_check', "role IN ('USER', 'ADMIN')"],
  ['users', 'users_auth_provider_check', "auth_provider IN ('EMAIL', 'GOOGLE')"],
  ['users', 'users_password_check', "auth_provider <> 'EMAIL' OR password_hash IS NOT NULL"],
  ['analysis_journals', 'analysis_journals_edition_check', "edition IN ('PAGI', 'SIANG', 'SORE')"],
  ['bookmarks', 'bookmarks_satu_konten_check', 'num_nonnulls(news_id, journal_id) = 1'],
  ['ai_discussions', 'ai_discussions_mode_check', "mode IN ('TANYA', 'RINGKAS')"],
];

async function jalankan() {
  await sequelize.sync();

  await sequelize.transaction(async (transaction) => {
    for (const [tabel, nama, syarat] of ATURAN_CHECK) {
      await sequelize.query(`ALTER TABLE ${tabel} DROP CONSTRAINT IF EXISTS ${nama}`, { transaction });
      await sequelize.query(`ALTER TABLE ${tabel} ADD CONSTRAINT ${nama} CHECK (${syarat})`, { transaction });
    }
    // Supabase membuka skema public lewat Data API miliknya. Dengan RLS aktif tanpa policy,
    // tabel tidak bisa dibaca dari sana. Backend tetap bisa karena masuk sebagai pemilik tabel.
    for (const model of Object.values(sequelize.models)) {
      await sequelize.query(`ALTER TABLE ${model.getTableName()} ENABLE ROW LEVEL SECURITY`, { transaction });
    }
  });

  console.log(`Tabel siap: ${Object.values(sequelize.models).map((m) => m.getTableName()).join(', ')}`);
}

jalankan()
  .catch((err) => {
    console.error(`Gagal menyiapkan tabel: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
