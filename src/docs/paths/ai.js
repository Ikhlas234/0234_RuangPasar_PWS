// Dokumentasi /ai/discussions
const { skema, endpoint, daftarDari, parameterQuery, parameterDaftar, PARAMETER_ID } = require('../bantuan');

const tag = 'Alya AI';
const data = skema('Riwayat');

module.exports = {
  '/ai/discussions': {
    get: endpoint({
      tag,
      summary: 'Daftar dan pencarian riwayat milik sendiri',
      parameters: [
        ...parameterDaftar('judul, pertanyaan, dan jawaban'),
        parameterQuery('mode', 'Jenis permintaan', { type: 'string', enum: ['TANYA', 'RINGKAS'] }),
      ],
      message: 'Daftar riwayat berhasil dimuat',
      data: daftarDari('KartuRiwayat'),
      berhalaman: true,
      gagal: [400],
    }),
    post: endpoint({
      tag,
      summary: 'Bertanya ke Alya AI dan menyimpan jawabannya',
      description: 'Maksimal 20 pertanyaan per pengguna per jam. Jawaban bisa membutuhkan waktu sampai 30 detik.',
      body: 'TanyaAlya',
      status: 201,
      message: 'Jawaban Alya AI tersimpan di riwayat',
      data,
      gagal: [400, 404, 429, 503],
    }),
  },
  '/ai/discussions/{id}': {
    get: endpoint({
      tag, summary: 'Detail riwayat', parameters: PARAMETER_ID, message: 'Detail riwayat berhasil dimuat', data, gagal: [404],
    }),
    put: endpoint({
      tag,
      summary: 'Mengubah judul dan catatan pribadi',
      description: 'Pertanyaan dan jawaban Alya tidak bisa diubah.',
      parameters: PARAMETER_ID,
      body: 'UbahRiwayat',
      message: 'Riwayat berhasil diperbarui',
      data,
      gagal: [400, 404],
    }),
    delete: endpoint({
      tag, summary: 'Menghapus riwayat', parameters: PARAMETER_ID, message: 'Riwayat berhasil dihapus', gagal: [404],
    }),
  },
};
