const { AiDiscussion, NewsArticle, AnalysisJournal } = require('../models');
const { sukses, gagal } = require('../utils/respon');
const { syaratCari, urutan, bacaHalaman } = require('../utils/konten');
const { tanyaAlya, GagalAlya, DISCLAIMER } = require('../utils/alya');

const TIDAK_ADA = 'Riwayat tidak ditemukan';

// Berita atau jurnal yang dirujuk, bila ada.
const KONTEN = [
  { model: NewsArticle, as: 'news', attributes: ['id_news', 'title', 'category'] },
  { model: AnalysisJournal, as: 'journal', attributes: ['id_journal', 'title', 'category', 'edition'] },
];

// Mengubah hasil query menjadi data yang dikirim ke client.
function formatDiskusi(diskusi) {
  const { user_id, news, journal, ...kolom } = diskusi.toJSON();
  return { ...kolom, konten: news || journal };
}

// user_id selalu ikut dicek, jadi riwayat milik orang lain dianggap tidak ada (404).
function ambilMilikSaya(req) {
  return AiDiscussion.findOne({
    where: { id_discussion: req.params.id, user_id: req.user.id_user },
    include: KONTEN,
  });
}

function judulOtomatis(mode, user_prompt, konten) {
  if (mode === 'RINGKAS') return `Ringkasan: ${konten.title}`.slice(0, 120);
  return user_prompt.replace(/\s+/g, ' ').slice(0, 60);
}

// Langkah pertama POST: mengambil berita atau jurnal yang dirujuk. Dijalankan sebelum batasAlya,
// supaya permintaan yang salah tidak mengurangi jatah pertanyaan pengguna.
async function muatKonten(req, res, next) {
  const { news_id, journal_id } = req.body;
  if (news_id) req.konten = await NewsArticle.findByPk(news_id);
  if (journal_id) req.konten = await AnalysisJournal.findByPk(journal_id);
  if ((news_id || journal_id) && !req.konten) return gagal(res, 404, 'Berita atau jurnal tidak ditemukan');
  return next();
}

// POST /api/ai/discussions: bertanya ke Alya lalu menyimpan jawabannya ke riwayat.
async function tanya(req, res) {
  const { mode, user_prompt, news_id, journal_id } = req.body;
  let ai_answer;
  try {
    ai_answer = await tanyaAlya({ mode, user_prompt, konten: req.konten });
  } catch (err) {
    if (!(err instanceof GagalAlya)) throw err;
    console.error(`Alya AI gagal: ${err.message}`);
    return gagal(res, 503, 'Alya AI sedang tidak tersedia, silakan coba lagi');
  }

  const { id_discussion } = await AiDiscussion.create({
    user_id: req.user.id_user,
    news_id,
    journal_id,
    mode,
    title: judulOtomatis(mode, user_prompt, req.konten),
    user_prompt,
    ai_answer,
    disclaimer: DISCLAIMER,
  });
  const diskusi = await AiDiscussion.findByPk(id_discussion, { include: KONTEN });
  return sukses(res, 201, 'Jawaban Alya AI tersimpan di riwayat', formatDiskusi(diskusi));
}

// GET /api/ai/discussions
async function daftar(req, res) {
  const { q, mode } = req.query;
  const { page, limit } = bacaHalaman(req.query);

  const where = q ? syaratCari(q, ['title', 'user_prompt', 'ai_answer']) : {};
  where.user_id = req.user.id_user;
  if (mode) where.mode = mode;

  const { count, rows } = await AiDiscussion.findAndCountAll({
    where,
    attributes: { exclude: ['ai_answer', 'disclaimer'] },
    include: KONTEN,
    order: urutan('terbaru', 'id_discussion'),
    limit,
    offset: (page - 1) * limit,
  });
  return sukses(res, 200, 'Daftar riwayat berhasil dimuat', rows.map(formatDiskusi), { page, limit, total: count });
}

// GET /api/ai/discussions/:id
async function detail(req, res) {
  const diskusi = await ambilMilikSaya(req);
  if (!diskusi) return gagal(res, 404, TIDAK_ADA);
  return sukses(res, 200, 'Detail riwayat berhasil dimuat', formatDiskusi(diskusi));
}

// PUT /api/ai/discussions/:id. Pertanyaan dan jawaban Alya tidak bisa diubah.
async function ubah(req, res) {
  const diskusi = await ambilMilikSaya(req);
  if (!diskusi) return gagal(res, 404, TIDAK_ADA);
  const { title, personal_note } = req.body;
  await diskusi.update({ title, personal_note });
  return sukses(res, 200, 'Riwayat berhasil diperbarui', formatDiskusi(diskusi));
}

// DELETE /api/ai/discussions/:id
async function hapus(req, res) {
  const jumlah = await AiDiscussion.destroy({
    where: { id_discussion: req.params.id, user_id: req.user.id_user },
  });
  if (jumlah === 0) return gagal(res, 404, TIDAK_ADA);
  return sukses(res, 200, 'Riwayat berhasil dihapus');
}

module.exports = { muatKonten, tanya, daftar, detail, ubah, hapus };
