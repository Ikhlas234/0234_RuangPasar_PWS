const { AnalysisJournal, User, Bookmark } = require('../models');
const { sukses, gagal } = require('../utils/respon');
const { hitungMenitBaca, syaratCari, urutan, bacaHalaman } = require('../utils/konten');

const TIDAK_ADA = 'Jurnal tidak ditemukan';

// Mengambil nama penulis dan bookmark milik pengguna yang sedang login saja.
function sertakan(id_user) {
  return [
    { model: User, as: 'penulis', attributes: ['nama_lengkap'] },
    { model: Bookmark, as: 'bookmarks', attributes: ['id_bookmark'], where: { user_id: id_user }, required: false },
  ];
}

// Mengubah hasil query menjadi data yang dikirim ke client.
function formatJurnal(jurnal) {
  const { penulis, bookmarks, created_by, ...kolom } = jurnal.toJSON();
  return { ...kolom, penulis: penulis.nama_lengkap, bookmark_id: bookmarks[0]?.id_bookmark ?? null };
}

function ambilJurnal(id, id_user) {
  return AnalysisJournal.findByPk(id, { include: sertakan(id_user) });
}

// Kolom yang boleh diisi lewat form. Kolom lain yang ikut dikirim client diabaikan.
function isiForm({ title, category, edition, summary, content, cover_image_url, is_featured }) {
  return {
    title, category, edition, summary, content, cover_image_url, is_featured,
    read_minutes: hitungMenitBaca(content),
  };
}

// GET /api/journals
async function daftar(req, res) {
  const { q, category, edition, sort } = req.query;
  const { page, limit } = bacaHalaman(req.query);

  const where = q ? syaratCari(q) : {};
  if (category) where.category = category;
  if (edition) where.edition = edition;

  const { count, rows } = await AnalysisJournal.findAndCountAll({
    where,
    attributes: { exclude: ['content'] },
    include: sertakan(req.user.id_user),
    distinct: true, // hasil gabungan dengan tabel bookmark tidak dihitung dua kali
    order: urutan(sort, 'id_journal'),
    limit,
    offset: (page - 1) * limit,
  });
  return sukses(res, 200, 'Daftar jurnal berhasil dimuat', rows.map(formatJurnal), { page, limit, total: count });
}

// GET /api/journals/:id
async function detail(req, res) {
  const jurnal = await ambilJurnal(req.params.id, req.user.id_user);
  if (!jurnal) return gagal(res, 404, TIDAK_ADA);
  return sukses(res, 200, 'Detail jurnal berhasil dimuat', formatJurnal(jurnal));
}

// POST /api/journals
async function buat(req, res) {
  // Penulis diambil dari akun yang login, bukan dari data yang dikirim.
  const { id_journal } = await AnalysisJournal.create({ ...isiForm(req.body), created_by: req.user.id_user });
  const jurnal = await ambilJurnal(id_journal, req.user.id_user);
  return sukses(res, 201, 'Jurnal berhasil ditambahkan', formatJurnal(jurnal));
}

// PUT /api/journals/:id
async function ubah(req, res) {
  const jurnal = await ambilJurnal(req.params.id, req.user.id_user);
  if (!jurnal) return gagal(res, 404, TIDAK_ADA);
  await jurnal.update(isiForm(req.body));
  return sukses(res, 200, 'Jurnal berhasil diperbarui', formatJurnal(jurnal));
}

// DELETE /api/journals/:id. Bookmark jurnal ini ikut terhapus oleh database.
async function hapus(req, res) {
  const jumlah = await AnalysisJournal.destroy({ where: { id_journal: req.params.id } });
  if (jumlah === 0) return gagal(res, 404, TIDAK_ADA);
  return sukses(res, 200, 'Jurnal berhasil dihapus');
}

module.exports = { daftar, detail, buat, ubah, hapus };
