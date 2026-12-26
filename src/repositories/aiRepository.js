// Operasi data tabel ai_discussions. user_id selalu ikut dicek, jadi riwayat milik orang lain tidak pernah terambil.
const { AiDiscussion, NewsArticle, AnalysisJournal } = require('../models');
const { syaratCari, urutan } = require('../utils/konten');

// Berita atau jurnal yang dirujuk, bila ada.
const KONTEN = [
  { model: NewsArticle, as: 'news', attributes: ['id_news', 'title', 'category'] },
  { model: AnalysisJournal, as: 'journal', attributes: ['id_journal', 'title', 'category', 'edition'] },
];

function cariMilik(user_id, id_discussion) {
  return AiDiscussion.findOne({ where: { id_discussion, user_id }, include: KONTEN });
}

function cariDanHitung({ user_id, q, mode, page, limit }) {
  const where = q ? syaratCari(q, ['title', 'user_prompt', 'ai_answer']) : {};
  where.user_id = user_id;
  if (mode) where.mode = mode;
  return AiDiscussion.findAndCountAll({
    where,
    attributes: { exclude: ['ai_answer', 'disclaimer'] },
    include: KONTEN,
    order: urutan('terbaru', 'id_discussion'),
    limit,
    offset: (page - 1) * limit,
  });
}

async function buat(data) {
  const { id_discussion } = await AiDiscussion.create(data);
  return id_discussion;
}

function ubah(diskusi, data) {
  return diskusi.update(data);
}

async function hapus(user_id, id_discussion) {
  return (await AiDiscussion.destroy({ where: { id_discussion, user_id } })) > 0;
}

module.exports = { cariMilik, cariDanHitung, buat, ubah, hapus };
