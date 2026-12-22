const { sequelize } = require('../models');
const { sukses, gagal } = require('../utils/respon');

// GET /api/status: memastikan server dan database bisa dihubungi.
async function cekStatus(req, res) {
  try {
    await sequelize.authenticate();
  } catch (err) {
    console.error(`Database tidak bisa dihubungi: ${err.message}`);
    return gagal(res, 503, 'Database tidak bisa dihubungi');
  }
  return sukses(res, 200, 'API RuangPasar berjalan', { database: 'terhubung' });
}

module.exports = { cekStatus };
