const { User } = require('../models');
const { sukses, gagal } = require('../utils/respon');
const { syaratCari, urutan, bacaHalaman } = require('../utils/konten');

const TIDAK_ADA = 'Pengguna tidak ditemukan';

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

module.exports = { daftar, detail };
