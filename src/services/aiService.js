// Aturan tanya jawab Alya AI dan riwayatnya. Milik orang lain dianggap tidak ada (404).
const aiRepository = require('../repositories/aiRepository');
const newsRepository = require('../repositories/newsRepository');
const journalRepository = require('../repositories/journalRepository');
const { KesalahanApi } = require('../utils/kesalahan');
const { bacaHalaman } = require('../utils/konten');
const { tanyaAlya, GagalAlya, DISCLAIMER } = require('../utils/alya');

const TIDAK_ADA = 'Riwayat tidak ditemukan';

// Mengubah hasil query menjadi data yang dikirim ke client.
function formatDiskusi(diskusi) {
  const { user_id, news, journal, ...kolom } = diskusi.toJSON();
  return { ...kolom, konten: news || journal };
}

function judulOtomatis(mode, user_prompt, konten) {
  if (mode === 'RINGKAS') return `Ringkasan: ${konten.title}`.slice(0, 120);
  return user_prompt.replace(/\s+/g, ' ').slice(0, 60);
}

async function ambil(id_user, id) {
  const diskusi = await aiRepository.cariMilik(id_user, id);
  if (!diskusi) throw new KesalahanApi(404, TIDAK_ADA);
  return diskusi;
}

// Berita atau jurnal yang dirujuk pertanyaan. Hasilnya null bila pertanyaan tidak merujuk konten.
async function cariKonten({ news_id, journal_id }) {
  if (!news_id && !journal_id) return null;
  const konten = news_id ? await newsRepository.cariById(news_id) : await journalRepository.cariById(journal_id);
  if (!konten) throw new KesalahanApi(404, 'Berita atau jurnal tidak ditemukan');
  return konten;
}

async function mintaJawaban(pertanyaan) {
  try {
    return await tanyaAlya(pertanyaan);
  } catch (err) {
    if (!(err instanceof GagalAlya)) throw err;
    console.error(`Alya AI gagal: ${err.message}`);
    throw new KesalahanApi(503, 'Alya AI sedang tidak tersedia, silakan coba lagi');
  }
}

// Bertanya ke Alya lalu menyimpan jawabannya ke riwayat.
async function tanya(id_user, { mode, user_prompt, news_id, journal_id }, konten) {
  const ai_answer = await mintaJawaban({ mode, user_prompt, konten });
  const id = await aiRepository.buat({
    user_id: id_user,
    news_id,
    journal_id,
    mode,
    title: judulOtomatis(mode, user_prompt, konten),
    user_prompt,
    ai_answer,
    disclaimer: DISCLAIMER,
  });
  return detail(id_user, id);
}

async function daftar(id_user, { q, mode, ...query }) {
  const { page, limit } = bacaHalaman(query);
  const { count, rows } = await aiRepository.cariDanHitung({ user_id: id_user, q, mode, page, limit });
  return { data: rows.map(formatDiskusi), meta: { page, limit, total: count } };
}

async function detail(id_user, id) {
  return formatDiskusi(await ambil(id_user, id));
}

// Pertanyaan dan jawaban Alya tidak bisa diubah.
async function ubah(id_user, id, { title, personal_note }) {
  const diskusi = await ambil(id_user, id);
  await aiRepository.ubah(diskusi, { title, personal_note });
  return formatDiskusi(diskusi);
}

async function hapus(id_user, id) {
  if (!(await aiRepository.hapus(id_user, id))) throw new KesalahanApi(404, TIDAK_ADA);
}

module.exports = { cariKonten, tanya, daftar, detail, ubah, hapus };
