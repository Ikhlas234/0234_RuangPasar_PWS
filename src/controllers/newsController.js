const { NewsArticle, User, Bookmark } = require('../models');
const { sukses, gagal } = require('../utils/respon');
const { hitungMenitBaca, syaratCari, urutan, bacaHalaman } = require('../utils/konten');

const TIDAK_ADA = 'Berita tidak ditemukan';

// Mengambil nama penulis dan bookmark milik pengguna yang sedang login saja.
function sertakan(id_user) {
  return [
    { model: User, as: 'penulis', attributes: ['nama_lengkap'] },
    { model: Bookmark, as: 'bookmarks', attributes: ['id_bookmark'], where: { user_id: id_user }, required: false },
  ];
}

// Mengubah hasil query menjadi data yang dikirim ke client.
function formatBerita(berita) {
  const { penulis, bookmarks, created_by, ...kolom } = berita.toJSON();
  return { ...kolom, penulis: penulis.nama_lengkap, bookmark_id: bookmarks[0]?.id_bookmark ?? null };
}

function ambilBerita(id, id_user) {
  return NewsArticle.findByPk(id, { include: sertakan(id_user) });
}

// Kolom yang boleh diisi lewat form. Kolom lain yang ikut dikirim client diabaikan.
function isiForm({ title, category, tag_label, summary, content, image_url, source_url, is_featured }) {
  return {
    title, category, tag_label, summary, content, image_url, source_url, is_featured,
    read_minutes: hitungMenitBaca(content),
  };
}

// GET /api/news
async function daftar(req, res) {
  const { q, category, sort, for_you } = req.query;
  const { page, limit } = bacaHalaman(req.query);

  const where = q ? syaratCari(q) : {};
  // for_you=true menampilkan berita sesuai minat pengguna. Bila category juga diisi, category yang dipakai.
  if (category) where.category = category;
  else if (for_you === 'true') where.category = req.user.interests;

  const { count, rows } = await NewsArticle.findAndCountAll({
    where,
    attributes: { exclude: ['content'] },
    include: sertakan(req.user.id_user),
    distinct: true, // hasil gabungan dengan tabel bookmark tidak dihitung dua kali
    order: urutan(sort, 'id_news'),
    limit,
    offset: (page - 1) * limit,
  });
  return sukses(res, 200, 'Daftar berita berhasil dimuat', rows.map(formatBerita), { page, limit, total: count });
}

// GET /api/news/:id
async function detail(req, res) {
  const berita = await ambilBerita(req.params.id, req.user.id_user);
  if (!berita) return gagal(res, 404, TIDAK_ADA);
  return sukses(res, 200, 'Detail berita berhasil dimuat', formatBerita(berita));
}

// POST /api/news
async function buat(req, res) {
  // Penulis diambil dari akun yang login, bukan dari data yang dikirim.
  const { id_news } = await NewsArticle.create({ ...isiForm(req.body), created_by: req.user.id_user });
  const berita = await ambilBerita(id_news, req.user.id_user);
  return sukses(res, 201, 'Berita berhasil ditambahkan', formatBerita(berita));
}

// PUT /api/news/:id
async function ubah(req, res) {
  const berita = await ambilBerita(req.params.id, req.user.id_user);
  if (!berita) return gagal(res, 404, TIDAK_ADA);
  await berita.update(isiForm(req.body));
  return sukses(res, 200, 'Berita berhasil diperbarui', formatBerita(berita));
}

// DELETE /api/news/:id. Bookmark berita ini ikut terhapus oleh database.
async function hapus(req, res) {
  const jumlah = await NewsArticle.destroy({ where: { id_news: req.params.id } });
  if (jumlah === 0) return gagal(res, 404, TIDAK_ADA);
  return sukses(res, 200, 'Berita berhasil dihapus');
}

module.exports = { daftar, detail, buat, ubah, hapus };
