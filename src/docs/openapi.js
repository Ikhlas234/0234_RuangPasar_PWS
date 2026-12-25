// Dokumen OpenAPI 3.0.3 yang ditampilkan Swagger UI di /api-docs.
const components = require('./skema');

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'RuangPasar API',
    version: '1.0.0',
    description:
      'REST API literasi pasar modal: berita, jurnal analisis, bookmark, Alya AI, dan kelola pengguna.\n\n' +
      '**Cara mencoba:** jalankan `POST /auth/login`, salin `access_token` dari respons, klik **Authorize**, ' +
      'tempel token tanpa kata Bearer, lalu coba endpoint lain. Token berlaku 15 menit.',
  },
  servers: [{ url: '/api', description: 'Server yang sedang dibuka (localhost atau Vercel)' }],
  tags: [
    { name: 'Status' },
    { name: 'Autentikasi', description: 'Mendaftar, masuk, dan mengelola token' },
    { name: 'Berita', description: 'Dibaca semua pengguna, dikelola ADMIN' },
    { name: 'Jurnal', description: 'Dibaca semua pengguna, dikelola ADMIN' },
    { name: 'Bookmark', description: 'Koleksi pribadi pengguna' },
    { name: 'Alya AI', description: 'Tanya jawab edukasi dan riwayatnya' },
    { name: 'Pengguna', description: 'Khusus ADMIN' },
  ],
  paths: {
    ...require('./paths/auth'),
    ...require('./paths/konten'),
    ...require('./paths/bookmark'),
    ...require('./paths/ai'),
    ...require('./paths/pengguna'),
  },
  components,
};
