const { AiDiscussion, NewsArticle, AnalysisJournal } = require('../models');
const { sukses, gagal } = require('../utils/respon');
const { tanyaAlya, GagalAlya, DISCLAIMER } = require('../utils/alya');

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

module.exports = { muatKonten, tanya };
