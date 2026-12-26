// Memastikan tabel buatan migration sesuai dengan model dan menolak data yang salah.
const fs = require('fs');
const path = require('path');
const { sequelize, kosongkanDatabase, buatPengguna, buatBerita, buatJurnal } = require('../bantuan');
const { User, Bookmark, AnalysisJournal } = require('../../src/models');
const { hapusTabelKosong } = require('../../database/bantuan');

const queryInterface = sequelize.getQueryInterface();

beforeEach(kosongkanDatabase);
afterAll(() => sequelize.close());

test('semua file migration sudah dijalankan', async () => {
  const [baris] = await sequelize.query('SELECT name FROM "SequelizeMeta" ORDER BY name');
  const file = fs.readdirSync(path.join(__dirname, '..', '..', 'database', 'migrations')).sort();
  expect(baris.map((b) => b.name)).toEqual(file);
});

test.each(Object.values(sequelize.models).map((model) => [model.getTableName(), model]))(
  'kolom tabel %s sama dengan modelnya',
  async (tabel, model) => {
    const ringkas = (kolom) => Object.fromEntries(kolom.sort(([a], [b]) => a.localeCompare(b)));
    const diTabel = Object.entries(await queryInterface.describeTable(tabel));
    const diModel = Object.values(model.getAttributes());
    expect(ringkas(diTabel.map(([nama, k]) => [nama, k.allowNull]))).toEqual(
      ringkas(diModel.map((k) => [k.field, k.allowNull !== false && !k.primaryKey]))
    );
  }
);

describe('database menolak data yang salah walaupun validasi di kode dilewati', () => {
  const tanpaValidasi = { validate: false, hooks: false };

  test('role yang tidak dikenal', async () => {
    const data = { nama_lengkap: 'Uji', email: 'uji@example.com', password_hash: 'x', role: 'BOS' };
    await expect(User.create(data, tanpaValidasi)).rejects.toThrow('users_role_check');
  });

  test('akun EMAIL tanpa kata sandi', async () => {
    const data = { nama_lengkap: 'Uji', email: 'uji@example.com' };
    await expect(User.create(data, tanpaValidasi)).rejects.toThrow('users_password_check');
  });

  test('bookmark yang merujuk berita dan jurnal sekaligus', async () => {
    const admin = await buatPengguna({ role: 'ADMIN' });
    const { id_news } = await buatBerita(admin);
    const { id_journal } = await buatJurnal(admin);
    const data = { user_id: admin.id, news_id: id_news, journal_id: id_journal };
    await expect(Bookmark.create(data, tanpaValidasi)).rejects.toThrow('bookmarks_satu_konten_check');
  });

  test('edisi jurnal yang tidak dikenal', async () => {
    const admin = await buatPengguna({ role: 'ADMIN' });
    const { id_journal } = await buatJurnal(admin);
    const ubah = AnalysisJournal.update({ edition: 'MALAM' }, { where: { id_journal }, ...tanpaValidasi });
    await expect(ubah).rejects.toThrow('analysis_journals_edition_check');
  });
});

test('membatalkan migration ditolak selama tabelnya berisi data', async () => {
  await buatPengguna();
  await expect(hapusTabelKosong(queryInterface, 'users')).rejects.toThrow('masih berisi data');
  expect(await User.count()).toBe(1);
});
