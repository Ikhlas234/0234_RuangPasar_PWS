const userService = require('../services/userService');
const { sukses } = require('../utils/respon');

// GET /api/users
async function daftar(req, res) {
  const { data, meta } = await userService.daftar(req.query);
  return sukses(res, 200, 'Daftar pengguna berhasil dimuat', data, meta);
}

// GET /api/users/:id
async function detail(req, res) {
  return sukses(res, 200, 'Detail pengguna berhasil dimuat', await userService.detail(req.params.id));
}

// POST /api/users. Berbeda dengan register, ADMIN boleh menentukan role akun baru.
async function buat(req, res) {
  return sukses(res, 201, 'Pengguna berhasil ditambahkan', await userService.buat(req.body));
}

// PUT /api/users/:id
async function ubah(req, res) {
  const data = await userService.ubah(req.params.id, req.body, req.user.id_user);
  return sukses(res, 200, 'Pengguna berhasil diperbarui', data);
}

// DELETE /api/users/:id
async function hapus(req, res) {
  await userService.hapus(req.params.id, req.user.id_user);
  return sukses(res, 200, 'Pengguna berhasil dihapus');
}

module.exports = { daftar, detail, buat, ubah, hapus };
