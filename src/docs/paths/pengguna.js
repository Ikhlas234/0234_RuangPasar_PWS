// Dokumentasi /users (khusus ADMIN)
const { skema, endpoint, daftarDari, parameterQuery, parameterDaftar, PARAMETER_ID } = require('../bantuan');

const tag = 'Pengguna';
const data = skema('Pengguna');

module.exports = {
  '/users': {
    get: endpoint({
      tag,
      summary: 'Daftar dan pencarian pengguna (ADMIN)',
      parameters: [
        ...parameterDaftar('nama dan email'),
        parameterQuery('role', 'Role', { type: 'string', enum: ['USER', 'ADMIN'] }),
      ],
      message: 'Daftar pengguna berhasil dimuat',
      data: daftarDari('Pengguna'),
      berhalaman: true,
      gagal: [400, 403],
    }),
    post: endpoint({
      tag,
      summary: 'Menambah pengguna (ADMIN)',
      body: 'TambahPengguna',
      status: 201,
      message: 'Pengguna berhasil ditambahkan',
      data,
      gagal: [400, 403, 409],
    }),
  },
  '/users/{id}': {
    get: endpoint({
      tag,
      summary: 'Detail pengguna (ADMIN)',
      parameters: PARAMETER_ID,
      message: 'Detail pengguna berhasil dimuat',
      data,
      gagal: [403, 404],
    }),
    put: endpoint({
      tag,
      summary: 'Mengubah nama, email, role, dan minat (ADMIN)',
      description: 'ADMIN tidak bisa menurunkan role akunnya sendiri (409).',
      parameters: PARAMETER_ID,
      body: 'UbahPengguna',
      message: 'Pengguna berhasil diperbarui',
      data,
      gagal: [400, 403, 404, 409],
    }),
    delete: endpoint({
      tag,
      summary: 'Menghapus pengguna (ADMIN)',
      description: 'Akun sendiri dan akun yang masih memiliki berita atau jurnal tidak bisa dihapus (409).',
      parameters: PARAMETER_ID,
      message: 'Pengguna berhasil dihapus',
      gagal: [403, 404, 409],
    }),
  },
};
