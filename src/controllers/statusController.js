const statusService = require('../services/statusService');
const { sukses } = require('../utils/respon');

// GET /api/status: memastikan server dan database bisa dihubungi.
async function cekStatus(req, res) {
  return sukses(res, 200, 'API RuangPasar berjalan', await statusService.cekStatus());
}

module.exports = { cekStatus };
