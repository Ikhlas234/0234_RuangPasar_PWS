const statusRepository = require('../repositories/statusRepository');
const { KesalahanApi } = require('../utils/kesalahan');

async function cekStatus() {
  try {
    await statusRepository.cekKoneksi();
  } catch (err) {
    console.error(`Database tidak bisa dihubungi: ${err.message}`);
    throw new KesalahanApi(503, 'Database tidak bisa dihubungi');
  }
  return { database: 'terhubung' };
}

module.exports = { cekStatus };
