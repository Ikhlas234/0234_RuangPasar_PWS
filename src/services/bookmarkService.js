// Aturan bookmark. Milik orang lain dianggap tidak ada (404).
const bookmarkRepository = require('../repositories/bookmarkRepository');
const { DataGanda, MelanggarRelasi } = require('../repositories/kesalahanData');
const { KesalahanApi } = require('../utils/kesalahan');
const { bacaHalaman } = require('../utils/konten');

const TIDAK_ADA = 'Bookmark tidak ditemukan';

// Mengubah hasil query menjadi data yang dikirim ke client.
function formatBookmark(bookmark) {
  const { user_id, news, journal, ...kolom } = bookmark.toJSON();
  return { ...kolom, type: news ? 'news' : 'journal', konten: news || journal };
}

async function ambil(id_user, id) {
  const bookmark = await bookmarkRepository.cariMilik(id_user, id);
  if (!bookmark) throw new KesalahanApi(404, TIDAK_ADA);
  return bookmark;
}

async function daftar(id_user, { q, type, ...query }) {
  const { page, limit } = bacaHalaman(query);
  const { count, rows } = await bookmarkRepository.cariDanHitung({ user_id: id_user, q, type, page, limit });
  return { data: rows.map(formatBookmark), meta: { page, limit, total: count } };
}

async function detail(id_user, id) {
  return formatBookmark(await ambil(id_user, id));
}

async function simpan(id_user, { news_id, journal_id, personal_note }) {
  let id;
  try {
    id = await bookmarkRepository.buat({ user_id: id_user, news_id, journal_id, personal_note });
  } catch (err) {
    // Database menolak konten yang sudah disimpan dan konten yang tidak ada.
    if (err instanceof DataGanda) throw new KesalahanApi(409, 'Konten ini sudah ada di bookmark Anda');
    if (err instanceof MelanggarRelasi) throw new KesalahanApi(404, 'Berita atau jurnal tidak ditemukan');
    throw err;
  }
  return detail(id_user, id);
}

// Hanya catatan pribadi yang bisa diubah.
async function ubahCatatan(id_user, id, personal_note) {
  const bookmark = await ambil(id_user, id);
  await bookmarkRepository.ubah(bookmark, { personal_note });
  return formatBookmark(bookmark);
}

async function hapus(id_user, id) {
  if (!(await bookmarkRepository.hapus(id_user, id))) throw new KesalahanApi(404, TIDAK_ADA);
}

module.exports = { daftar, detail, simpan, ubahCatatan, hapus };
