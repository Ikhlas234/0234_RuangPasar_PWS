const bookmarkService = require('../services/bookmarkService');
const { sukses } = require('../utils/respon');

// GET /api/bookmarks
async function daftar(req, res) {
  const { data, meta } = await bookmarkService.daftar(req.user.id_user, req.query);
  return sukses(res, 200, 'Daftar bookmark berhasil dimuat', data, meta);
}

// GET /api/bookmarks/:id
async function detail(req, res) {
  const data = await bookmarkService.detail(req.user.id_user, req.params.id);
  return sukses(res, 200, 'Detail bookmark berhasil dimuat', data);
}

// POST /api/bookmarks
async function simpan(req, res) {
  const data = await bookmarkService.simpan(req.user.id_user, req.body);
  return sukses(res, 201, 'Berhasil disimpan ke bookmark', data);
}

// PUT /api/bookmarks/:id
async function ubahCatatan(req, res) {
  const data = await bookmarkService.ubahCatatan(req.user.id_user, req.params.id, req.body.personal_note);
  return sukses(res, 200, 'Catatan berhasil diperbarui', data);
}

// DELETE /api/bookmarks/:id
async function hapus(req, res) {
  await bookmarkService.hapus(req.user.id_user, req.params.id);
  return sukses(res, 200, 'Bookmark berhasil dihapus');
}

module.exports = { daftar, detail, simpan, ubahCatatan, hapus };
