const bcrypt = require('bcrypt');
const { UniqueConstraintError } = require('sequelize');
const { User } = require('../models');
const { SALT_ROUNDS } = require('./authController');
const { sukses, gagal } = require('../utils/respon');
const { syaratCari, urutan, bacaHalaman } = require('../utils/konten');

const TIDAK_ADA = 'Pengguna tidak ditemukan';
const EMAIL_GANDA = 'Email sudah terdaftar';

// Kode PostgreSQL saat data tidak bisa dihapus karena masih dirujuk tabel lain:
// 23503 di versi 17 (Supabase), 23001 mulai versi 18.
const MASIH_DIRUJUK = ['23503', '23001'];

// Data akun yang dilihat ADMIN, tanpa hash kata sandi dan token.
function formatPengguna({ id_user, nama_lengkap, email, role, interests, auth_provider, created_at, updated_at }) {
  return { id_user, nama_lengkap, email, role, interests, auth_provider, created_at, updated_at };
}

// GET /api/users
async function daftar(req, res) {
  const { q, role } = req.query;
  const { page, limit } = bacaHalaman(req.query);

  const where = q ? syaratCari(q, ['nama_lengkap', 'email']) : {};
  if (role) where.role = role;

  const { count, rows } = await User.findAndCountAll({
    where,
    order: urutan('terbaru', 'id_user'),
    limit,
    offset: (page - 1) * limit,
  });
  return sukses(res, 200, 'Daftar pengguna berhasil dimuat', rows.map(formatPengguna), { page, limit, total: count });
}

// GET /api/users/:id
async function detail(req, res) {
  const user = await User.findByPk(req.params.id);
  if (!user) return gagal(res, 404, TIDAK_ADA);
  return sukses(res, 200, 'Detail pengguna berhasil dimuat', formatPengguna(user));
}

// POST /api/users. Berbeda dengan register, ADMIN boleh menentukan role akun baru.
async function buat(req, res) {
  const { nama_lengkap, email, password, role, interests } = req.body;
  try {
    const user = await User.create({
      nama_lengkap,
      email,
      password_hash: await bcrypt.hash(password, SALT_ROUNDS),
      role,
      interests: [...new Set(interests)],
    });
    return sukses(res, 201, 'Pengguna berhasil ditambahkan', formatPengguna(user));
  } catch (err) {
    if (err instanceof UniqueConstraintError) return gagal(res, 409, EMAIL_GANDA);
    throw err;
  }
}

// PUT /api/users/:id. Kata sandi tidak bisa diubah dari sini.
async function ubah(req, res) {
  const { nama_lengkap, email, role, interests } = req.body;
  const user = await User.findByPk(req.params.id);
  if (!user) return gagal(res, 404, TIDAK_ADA);
  // Mencegah ADMIN mengunci dirinya sendiri dari fitur ini.
  if (user.id_user === req.user.id_user && role !== 'ADMIN') {
    return gagal(res, 409, 'Anda tidak bisa menurunkan role akun sendiri');
  }
  try {
    await user.update({ nama_lengkap, email, role, interests: [...new Set(interests)] });
    return sukses(res, 200, 'Pengguna berhasil diperbarui', formatPengguna(user));
  } catch (err) {
    if (err instanceof UniqueConstraintError) return gagal(res, 409, EMAIL_GANDA);
    throw err;
  }
}

// DELETE /api/users/:id. Bookmark dan riwayat AI miliknya ikut terhapus oleh database.
async function hapus(req, res) {
  const id_user = Number(req.params.id);
  if (id_user === req.user.id_user) return gagal(res, 409, 'Anda tidak bisa menghapus akun sendiri');
  try {
    const jumlah = await User.destroy({ where: { id_user } });
    if (jumlah === 0) return gagal(res, 404, TIDAK_ADA);
    return sukses(res, 200, 'Pengguna berhasil dihapus');
  } catch (err) {
    if (MASIH_DIRUJUK.includes(err.original?.code)) {
      return gagal(res, 409, 'Pengguna masih memiliki berita atau jurnal');
    }
    throw err;
  }
}

module.exports = { daftar, detail, buat, ubah, hapus };
