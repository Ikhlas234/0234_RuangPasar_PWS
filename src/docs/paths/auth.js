// Dokumentasi /status dan /auth
const { skema, endpoint } = require('../bantuan');

const tag = 'Autentikasi';

module.exports = {
  '/status': {
    get: endpoint({
      tag: 'Status',
      summary: 'Memeriksa server dan database',
      publik: true,
      message: 'API RuangPasar berjalan',
      data: { type: 'object', properties: { database: { type: 'string', example: 'terhubung' } } },
      gagal: [503],
    }),
  },
  '/auth/register': {
    post: endpoint({
      tag,
      summary: 'Mendaftar akun baru',
      description: 'Akun baru selalu memiliki role USER.',
      publik: true,
      body: 'Register',
      status: 201,
      message: 'Registrasi berhasil, silakan masuk',
      data: skema('Akun'),
      gagal: [400, 409],
    }),
  },
  '/auth/login': {
    post: endpoint({
      tag,
      summary: 'Masuk dan mendapatkan token',
      description: 'Maksimal 5 percobaan per menit. Salin access_token ke tombol Authorize untuk mencoba endpoint lain.',
      publik: true,
      body: 'Login',
      message: 'Login berhasil',
      data: skema('HasilLogin'),
      gagal: [400, 401, 429],
    }),
  },
  '/auth/refresh': {
    post: endpoint({
      tag,
      summary: 'Menukar refresh token dengan token baru',
      description: 'Refresh token berlaku 7 hari dan hanya bisa dipakai sekali.',
      publik: true,
      body: 'RefreshToken',
      message: 'Token berhasil diperbarui',
      data: skema('PasanganToken'),
      gagal: [400, 401],
    }),
  },
  '/auth/logout': {
    post: endpoint({ tag, summary: 'Keluar dan membatalkan refresh token', message: 'Logout berhasil' }),
  },
};
