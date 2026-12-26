const { gagal } = require('../utils/respon');
const { KesalahanApi } = require('../utils/kesalahan');

// Alamat yang tidak cocok dengan route mana pun.
function tidakDitemukan(req, res) {
  return gagal(res, 404, 'Endpoint tidak ditemukan');
}

// Penangan error terakhir. KesalahanApi dari service dikirim apa adanya. Detail error lain
// hanya dicatat di log server, tidak dikirim ke client.
// Express mengenali penangan error dari jumlah parameternya, jadi next harus tetap ditulis.
function penanganError(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof KesalahanApi) return gagal(res, err.status, err.message);
  if (err.type === 'entity.parse.failed') return gagal(res, 400, 'Format JSON tidak valid');
  if (err.type === 'entity.too.large') return gagal(res, 413, 'Data yang dikirim terlalu besar');
  console.error(err);
  return gagal(res, 500, 'Terjadi kesalahan pada server');
}

module.exports = { tidakDitemukan, penanganError };
