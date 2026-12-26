const aiService = require('../services/aiService');
const { sukses } = require('../utils/respon');

// Langkah pertama POST: mengambil berita atau jurnal yang dirujuk. Dijalankan sebelum batasAlya,
// supaya permintaan yang salah tidak mengurangi jatah pertanyaan pengguna.
async function muatKonten(req, res, next) {
  req.konten = await aiService.cariKonten(req.body);
  return next();
}

// POST /api/ai/discussions
async function tanya(req, res) {
  const data = await aiService.tanya(req.user.id_user, req.body, req.konten);
  return sukses(res, 201, 'Jawaban Alya AI tersimpan di riwayat', data);
}

// GET /api/ai/discussions
async function daftar(req, res) {
  const { data, meta } = await aiService.daftar(req.user.id_user, req.query);
  return sukses(res, 200, 'Daftar riwayat berhasil dimuat', data, meta);
}

// GET /api/ai/discussions/:id
async function detail(req, res) {
  const data = await aiService.detail(req.user.id_user, req.params.id);
  return sukses(res, 200, 'Detail riwayat berhasil dimuat', data);
}

// PUT /api/ai/discussions/:id
async function ubah(req, res) {
  const data = await aiService.ubah(req.user.id_user, req.params.id, req.body);
  return sukses(res, 200, 'Riwayat berhasil diperbarui', data);
}

// DELETE /api/ai/discussions/:id
async function hapus(req, res) {
  await aiService.hapus(req.user.id_user, req.params.id);
  return sukses(res, 200, 'Riwayat berhasil dihapus');
}

module.exports = { muatKonten, tanya, daftar, detail, ubah, hapus };
