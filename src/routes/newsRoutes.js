// Route /api/news. Semua pengguna yang login boleh membaca, hanya ADMIN yang boleh mengubah.
const express = require('express');
const news = require('../controllers/newsController');
const { verifikasiToken, wajibRole } = require('../middleware/auth');
const {
  teksOpsional, urlOpsional, teksQuery, aturanFormKonten, aturanDaftarKonten, cekId, cekValidasi,
} = require('../middleware/validasi');
const { KATEGORI_BERITA } = require('../config/kategori');
const { tangani } = require('../utils/respon');

const router = express.Router();

const aturanDaftar = [
  ...aturanDaftarKonten(KATEGORI_BERITA),
  teksQuery('for_you').isIn(['true', 'false']).withMessage('for_you harus true atau false'),
];
const aturanForm = [
  ...aturanFormKonten(KATEGORI_BERITA, 100),
  teksOpsional('tag_label', 'Tag', 50),
  urlOpsional('image_url', 'URL gambar'),
  urlOpsional('source_url', 'URL sumber'),
];
const idBerita = cekId('Berita tidak ditemukan');
const khususAdmin = wajibRole('ADMIN');

router.use(verifikasiToken);
router.get('/', aturanDaftar, cekValidasi, tangani(news.daftar));
router.get('/:id', idBerita, tangani(news.detail));
router.post('/', khususAdmin, aturanForm, cekValidasi, tangani(news.buat));
router.put('/:id', khususAdmin, idBerita, aturanForm, cekValidasi, tangani(news.ubah));
router.delete('/:id', khususAdmin, idBerita, tangani(news.hapus));

module.exports = router;
