// Menerjemahkan error PostgreSQL, supaya service tidak perlu mengenal Sequelize dan kode error database.
class DataGanda extends Error {}
class MelanggarRelasi extends Error {}

const JENIS = {
  23505: DataGanda, // melanggar aturan UNIQUE
  23503: MelanggarRelasi, // data yang dirujuk tidak ada, atau data masih dirujuk tabel lain
  23001: MelanggarRelasi, // sama dengan di atas untuk ON DELETE RESTRICT, mulai PostgreSQL 18
};

async function terjemahkan(query) {
  try {
    return await query;
  } catch (err) {
    const Jenis = JENIS[err.original?.code];
    throw Jenis ? new Jenis(err.message) : err;
  }
}

module.exports = { DataGanda, MelanggarRelasi, terjemahkan };
