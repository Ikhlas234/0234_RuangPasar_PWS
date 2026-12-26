// Operasi data tabel bookmarks. user_id selalu ikut dicek, jadi bookmark milik orang lain tidak pernah terambil.
const { Bookmark, NewsArticle, AnalysisJournal } = require('../models');
const { syaratCari, urutan } = require('../utils/konten');
const { terjemahkan } = require('./kesalahanData');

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

function cariMilik(user_id, id_bookmark) {
  return Bookmark.findOne({ where: { id_bookmark, user_id }, include: KONTEN });
}

function cariDanHitung({ user_id, q, type, page, limit }) {
  // Kata kunci dicari di judul berita, judul jurnal, dan catatan pribadi.
  const where = q ? syaratCari(q, ['$news.title$', '$journal.title$', 'personal_note']) : {};
  where.user_id = user_id;
  if (type === 'news') where.journal_id = null;
  if (type === 'journal') where.news_id = null;
  return Bookmark.findAndCountAll({
    where,
    include: KONTEN,
    order: urutan('terbaru', 'id_bookmark'),
    limit,
    offset: (page - 1) * limit,
  });
}

async function buat(data) {
  const { id_bookmark } = await terjemahkan(Bookmark.create(data));
  return id_bookmark;
}

function ubah(bookmark, data) {
  return bookmark.update(data);
}

async function hapus(user_id, id_bookmark) {
  return (await Bookmark.destroy({ where: { id_bookmark, user_id } })) > 0;
}

module.exports = { cariMilik, cariDanHitung, buat, ubah, hapus };
