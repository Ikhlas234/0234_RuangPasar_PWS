// Alat bantu daftar dan pencarian yang dipakai bersama oleh semua fitur.
const { Op } = require('sequelize');

// Lama baca dihitung server: 200 kata per menit, dibulatkan ke atas.
function hitungMenitBaca(content) {
  return Math.ceil(content.split(/\s+/).length / 200);
}

// Syarat pencarian kata kunci di beberapa kolom, tanpa membedakan huruf besar/kecil.
// Tanda % dan _ punya arti khusus di ILIKE, jadi diberi \ supaya dicari sebagai huruf biasa.
function syaratCari(q, kolom = ['title', 'summary', 'content']) {
  const pola = { [Op.iLike]: `%${q.replace(/[\\%_]/g, '\\$&')}%` };
  return { [Op.or]: kolom.map((nama) => ({ [nama]: pola })) };
}

// Pilihan urutan daftar. Id ditambahkan supaya urutan tetap pasti bila nilainya sama.
const PILIHAN_SORT = ['terbaru', 'terlama', 'tersingkat'];
function urutan(sort, kolomId) {
  if (sort === 'terlama') return [['created_at', 'ASC'], [kolomId, 'ASC']];
  if (sort === 'tersingkat') return [['read_minutes', 'ASC'], [kolomId, 'DESC']];
  return [['created_at', 'DESC'], [kolomId, 'DESC']];
}

// Nomor halaman dan jumlah item dari alamat, misalnya ?page=2&limit=10.
function bacaHalaman({ page = 1, limit = 20 }) {
  return { page: Number(page), limit: Number(limit) };
}

module.exports = { hitungMenitBaca, syaratCari, urutan, bacaHalaman, PILIHAN_SORT };
