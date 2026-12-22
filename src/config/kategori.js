// Kode pilihan yang dipakai bersama oleh model dan validasi.

// Ketujuh kategori berita juga dipakai sebagai pilihan minat pengguna.
const KATEGORI_BERITA = [
  'SAHAM_IDX',
  'KRIPTO_WEB3',
  'REKSADANA',
  'EKONOMI_MAKRO',
  'PERBANKAN',
  'REGULASI',
  'EDUKASI',
];
const KATEGORI_MINAT = KATEGORI_BERITA;

const KATEGORI_JURNAL = ['SAHAM_IDX', 'KRIPTO_WEB3', 'EKONOMI_MAKRO', 'PASAR_MODAL', 'TECH_GLOBAL'];
const EDISI_JURNAL = ['PAGI', 'SIANG', 'SORE'];

module.exports = { KATEGORI_BERITA, KATEGORI_MINAT, KATEGORI_JURNAL, EDISI_JURNAL };
