const journalService = require('../services/journalService');
const { sukses } = require('../utils/respon');

// GET /api/journals
async function daftar(req, res) {
  const { data, meta } = await journalService.daftar(req.query, req.user);
  return sukses(res, 200, 'Daftar jurnal berhasil dimuat', data, meta);
}

// GET /api/journals/:id
async function detail(req, res) {
  return sukses(res, 200, 'Detail jurnal berhasil dimuat', await journalService.detail(req.params.id, req.user));
}

// POST /api/journals
async function buat(req, res) {
  return sukses(res, 201, 'Jurnal berhasil ditambahkan', await journalService.buat(req.body, req.user));
}

// PUT /api/journals/:id
async function ubah(req, res) {
  return sukses(res, 200, 'Jurnal berhasil diperbarui', await journalService.ubah(req.params.id, req.body, req.user));
}

// DELETE /api/journals/:id
async function hapus(req, res) {
  await journalService.hapus(req.params.id);
  return sukses(res, 200, 'Jurnal berhasil dihapus');
}

module.exports = { daftar, detail, buat, ubah, hapus };
