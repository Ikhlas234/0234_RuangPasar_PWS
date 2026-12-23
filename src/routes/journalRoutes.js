// Route /api/journals. Semua pengguna yang login boleh membaca, hanya ADMIN yang boleh mengubah.
const express = require('express');
const journal = require('../controllers/journalController');
const { verifikasiToken, wajibRole } = require('../middleware/auth');
const {
  teks, urlOpsional, teksQuery, aturanFormKonten, aturanDaftarKonten, cekId, cekValidasi,
} = require('../middleware/validasi');
const { KATEGORI_JURNAL, EDISI_JURNAL } = require('../config/kategori');
const { tangani } = require('../utils/respon');

const router = express.Router();

const PESAN_EDISI = `Edisi harus salah satu dari: ${EDISI_JURNAL.join(', ')}`;
const aturanDaftar = [
  ...aturanDaftarKonten(KATEGORI_JURNAL),
  teksQuery('edition').isIn(EDISI_JURNAL).withMessage(PESAN_EDISI),
];
const aturanForm = [
  ...aturanFormKonten(KATEGORI_JURNAL, 200),
  teks('edition', 'Edisi').isIn(EDISI_JURNAL).withMessage(PESAN_EDISI),
  urlOpsional('cover_image_url', 'URL sampul'),
];
const idJurnal = cekId('Jurnal tidak ditemukan');
const khususAdmin = wajibRole('ADMIN');

router.use(verifikasiToken);
router.get('/', aturanDaftar, cekValidasi, tangani(journal.daftar));
router.get('/:id', idJurnal, tangani(journal.detail));
router.post('/', khususAdmin, aturanForm, cekValidasi, tangani(journal.buat));
router.put('/:id', khususAdmin, idJurnal, aturanForm, cekValidasi, tangani(journal.ubah));
router.delete('/:id', khususAdmin, idJurnal, tangani(journal.hapus));

module.exports = router;
