// Alat bantu migration. Semuanya aman dijalankan pada database yang tabelnya sudah ada.

// Aturan CHECK membuat database menolak nilai yang salah walaupun validasi di kode terlewat.
function pasangCheck(queryInterface, tabel, nama, syarat) {
  return queryInterface.sequelize.query(
    `ALTER TABLE ${tabel} DROP CONSTRAINT IF EXISTS ${nama}, ADD CONSTRAINT ${nama} CHECK (${syarat})`
  );
}

// Index mempercepat pencarian. Index unik juga mencegah data ganda.
function pasangIndex(queryInterface, tabel, kolom, { unik = false } = {}) {
  const nama = [tabel, ...kolom].join('_');
  return queryInterface.sequelize.query(
    `CREATE ${unik ? 'UNIQUE ' : ''}INDEX IF NOT EXISTS ${nama} ON ${tabel} (${kolom.join(', ')})`
  );
}

// Supabase membuka skema public lewat Data API miliknya. Dengan RLS aktif tanpa policy,
// tabel tidak bisa dibaca dari sana. Backend tetap bisa karena masuk sebagai pemilik tabel.
function aktifkanRls(queryInterface, tabel) {
  return queryInterface.sequelize.query(`ALTER TABLE ${tabel} ENABLE ROW LEVEL SECURITY`);
}

// Dipakai saat migration dibatalkan. Tabel yang masih berisi data tidak dihapus, supaya
// perintah db:migrate:undo tidak menghilangkan data tanpa sengaja.
async function hapusTabelKosong(queryInterface, tabel) {
  const [[{ berisi }]] = await queryInterface.sequelize.query(`SELECT EXISTS (SELECT 1 FROM ${tabel}) AS berisi`);
  if (berisi) throw new Error(`Tabel ${tabel} masih berisi data, jadi migration tidak dibatalkan`);
  await queryInterface.dropTable(tabel);
}

module.exports = { pasangCheck, pasangIndex, aktifkanRls, hapusTabelKosong };
