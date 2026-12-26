const newsService = require('../services/newsService');
const { sukses } = require('../utils/respon');

// GET /api/news
async function daftar(req, res) {
  const { data, meta } = await newsService.daftar(req.query, req.user);
  return sukses(res, 200, 'Daftar berita berhasil dimuat', data, meta);
}

// GET /api/news/:id
async function detail(req, res) {
  return sukses(res, 200, 'Detail berita berhasil dimuat', await newsService.detail(req.params.id, req.user));
}

// POST /api/news
async function buat(req, res) {
  return sukses(res, 201, 'Berita berhasil ditambahkan', await newsService.buat(req.body, req.user));
}

// PUT /api/news/:id
async function ubah(req, res) {
  return sukses(res, 200, 'Berita berhasil diperbarui', await newsService.ubah(req.params.id, req.body, req.user));
}

// DELETE /api/news/:id
async function hapus(req, res) {
  await newsService.hapus(req.params.id);
  return sukses(res, 200, 'Berita berhasil dihapus');
}

module.exports = { daftar, detail, buat, ubah, hapus };
