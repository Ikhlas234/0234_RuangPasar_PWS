const { UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');
const { Bookmark, NewsArticle, AnalysisJournal } = require('../models');
const { sukses, gagal } = require('../utils/respon');
const { syaratCari, urutan, bacaHalaman } = require('../utils/konten');

const TIDAK_ADA = 'Bookmark tidak ditemukan';

// Kartu konten yang disimpan. Setiap bookmark berisi salah satu: berita atau jurnal.
const KONTEN = [
  {
    model: NewsArticle,
    as: 'news',
    attributes: ['id_news', 'title', 'category', 'summary', 'image_url', 'read_minutes'],
  },
  {
    model: AnalysisJournal,
    as: 'journal',
    attributes: ['id_journal', 'title', 'category', 'edition', 'summary', 'cover_image_url', 'read_minutes'],
  },
];

// Mengubah hasil query menjadi data yang dikirim ke client.
function formatBookmark(bookmark) {
  const { user_id, news, journal, ...kolom } = bookmark.toJSON();
  return { ...kolom, type: news ? 'news' : 'journal', konten: news || journal };
}

// user_id selalu ikut dicek, jadi bookmark milik orang lain dianggap tidak ada (404).
function ambilMilikSaya(req) {
  return Bookmark.findOne({
    where: { id_bookmark: req.params.id, user_id: req.user.id_user },
    include: KONTEN,
  });
}

// GET /api/bookmarks
async function daftar(req, res) {
  const { q, type } = req.query;
  const { page, limit } = bacaHalaman(req.query);

  // Kata kunci dicari di judul berita, judul jurnal, dan catatan pribadi.
  const where = q ? syaratCari(q, ['$news.title$', '$journal.title$', 'personal_note']) : {};
  where.user_id = req.user.id_user;
  if (type === 'news') where.journal_id = null;
  if (type === 'journal') where.news_id = null;

  const { count, rows } = await Bookmark.findAndCountAll({
    where,
    include: KONTEN,
    order: urutan('terbaru', 'id_bookmark'),
    limit,
    offset: (page - 1) * limit,
  });
  return sukses(res, 200, 'Daftar bookmark berhasil dimuat', rows.map(formatBookmark), { page, limit, total: count });
}

// GET /api/bookmarks/:id
async function detail(req, res) {
  const bookmark = await ambilMilikSaya(req);
  if (!bookmark) return gagal(res, 404, TIDAK_ADA);
  return sukses(res, 200, 'Detail bookmark berhasil dimuat', formatBookmark(bookmark));
}

// POST /api/bookmarks
async function simpan(req, res) {
  const { news_id, journal_id, personal_note } = req.body;
  try {
    const { id_bookmark } = await Bookmark.create({
      user_id: req.user.id_user, news_id, journal_id, personal_note,
    });
    const bookmark = await Bookmark.findByPk(id_bookmark, { include: KONTEN });
    return sukses(res, 201, 'Berhasil disimpan ke bookmark', formatBookmark(bookmark));
  } catch (err) {
    // Database menolak konten yang sudah disimpan dan konten yang tidak ada.
    if (err instanceof UniqueConstraintError) return gagal(res, 409, 'Konten ini sudah ada di bookmark Anda');
    if (err instanceof ForeignKeyConstraintError) return gagal(res, 404, 'Berita atau jurnal tidak ditemukan');
    throw err;
  }
}

// PUT /api/bookmarks/:id. Hanya catatan pribadi yang bisa diubah.
async function ubahCatatan(req, res) {
  const bookmark = await ambilMilikSaya(req);
  if (!bookmark) return gagal(res, 404, TIDAK_ADA);
  await bookmark.update({ personal_note: req.body.personal_note });
  return sukses(res, 200, 'Catatan berhasil diperbarui', formatBookmark(bookmark));
}

// DELETE /api/bookmarks/:id
async function hapus(req, res) {
  const jumlah = await Bookmark.destroy({
    where: { id_bookmark: req.params.id, user_id: req.user.id_user },
  });
  if (jumlah === 0) return gagal(res, 404, TIDAK_ADA);
  return sukses(res, 200, 'Bookmark berhasil dihapus');
}

module.exports = { daftar, detail, simpan, ubahCatatan, hapus };
