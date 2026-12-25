// Dokumentasi /bookmarks
const { skema, endpoint, daftarDari, parameterQuery, parameterDaftar, PARAMETER_ID } = require('../bantuan');

const tag = 'Bookmark';
const data = skema('Bookmark');

module.exports = {
  '/bookmarks': {
    get: endpoint({
      tag,
      summary: 'Daftar dan pencarian bookmark milik sendiri',
      parameters: [
        ...parameterDaftar('judul konten dan catatan pribadi'),
        parameterQuery('type', 'Jenis konten', { type: 'string', enum: ['news', 'journal'] }),
      ],
      message: 'Daftar bookmark berhasil dimuat',
      data: daftarDari('Bookmark'),
      berhalaman: true,
      gagal: [400],
    }),
    post: endpoint({
      tag,
      summary: 'Menyimpan satu berita atau jurnal',
      description: 'Konten yang sama tidak bisa disimpan dua kali (409).',
      body: 'FormBookmark',
      status: 201,
      message: 'Berhasil disimpan ke bookmark',
      data,
      gagal: [400, 404, 409],
    }),
  },
  '/bookmarks/{id}': {
    get: endpoint({
      tag, summary: 'Detail bookmark', parameters: PARAMETER_ID, message: 'Detail bookmark berhasil dimuat', data, gagal: [404],
    }),
    put: endpoint({
      tag,
      summary: 'Mengubah catatan pribadi',
      parameters: PARAMETER_ID,
      body: 'UbahCatatan',
      message: 'Catatan berhasil diperbarui',
      data,
      gagal: [400, 404],
    }),
    delete: endpoint({
      tag, summary: 'Menghapus bookmark', parameters: PARAMETER_ID, message: 'Bookmark berhasil dihapus', gagal: [404],
    }),
  },
};
