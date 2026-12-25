// Dokumentasi /news dan /journals. Keduanya punya lima endpoint yang sama.
const { skema, endpoint, daftarDari, parameterQuery, parameterDaftar, PARAMETER_ID } = require('../bantuan');
const { KATEGORI_BERITA, KATEGORI_JURNAL, EDISI_JURNAL } = require('../../config/kategori');
const { PILIHAN_SORT } = require('../../utils/konten');

function pathKonten({ alamat, tag, nama, kategori, tambahan }) {
  const label = nama.toLowerCase();
  const data = skema(nama);
  return {
    [`/${alamat}`]: {
      get: endpoint({
        tag,
        summary: `Daftar dan pencarian ${label}`,
        parameters: [
          ...parameterDaftar('judul, ringkasan, dan isi'),
          parameterQuery('category', 'Kategori', { type: 'string', enum: kategori }),
          parameterQuery('sort', 'Urutan', { type: 'string', enum: PILIHAN_SORT, default: 'terbaru' }),
          tambahan,
        ],
        message: `Daftar ${label} berhasil dimuat`,
        data: daftarDari(`Kartu${nama}`),
        berhalaman: true,
        gagal: [400],
      }),
      post: endpoint({
        tag,
        summary: `Menambah ${label} (ADMIN)`,
        body: `Form${nama}`,
        status: 201,
        message: `${nama} berhasil ditambahkan`,
        data,
        gagal: [400, 403],
      }),
    },
    [`/${alamat}/{id}`]: {
      get: endpoint({
        tag, summary: `Detail ${label}`, parameters: PARAMETER_ID, message: `Detail ${label} berhasil dimuat`, data, gagal: [404],
      }),
      put: endpoint({
        tag,
        summary: `Mengubah ${label} (ADMIN)`,
        parameters: PARAMETER_ID,
        body: `Form${nama}`,
        message: `${nama} berhasil diperbarui`,
        data,
        gagal: [400, 403, 404],
      }),
      delete: endpoint({
        tag,
        summary: `Menghapus ${label} (ADMIN)`,
        parameters: PARAMETER_ID,
        message: `${nama} berhasil dihapus`,
        gagal: [403, 404],
      }),
    },
  };
}

module.exports = {
  ...pathKonten({
    alamat: 'news',
    tag: 'Berita',
    nama: 'Berita',
    kategori: KATEGORI_BERITA,
    tambahan: parameterQuery('for_you', 'true untuk menampilkan berita sesuai minat Anda', { type: 'boolean' }),
  }),
  ...pathKonten({
    alamat: 'journals',
    tag: 'Jurnal',
    nama: 'Jurnal',
    kategori: KATEGORI_JURNAL,
    tambahan: parameterQuery('edition', 'Edisi', { type: 'string', enum: EDISI_JURNAL }),
  }),
};
