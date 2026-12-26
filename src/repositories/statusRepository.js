const { sequelize } = require('../models');

// Gagal dengan error bila database tidak bisa dihubungi.
function cekKoneksi() {
  return sequelize.authenticate();
}

module.exports = { cekKoneksi };
