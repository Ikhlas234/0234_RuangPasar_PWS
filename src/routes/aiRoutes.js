// Route /api/ai/discussions. Setiap pengguna hanya bisa mengakses riwayat miliknya sendiri.
const express = require('express');
const { body } = require('express-validator');
const ai = require('../controllers/aiController');
const { verifikasiToken } = require('../middleware/auth');
const { batasAlya } = require('../middleware/batasPermintaan');
const {
  teks, teksQuery, idKonten, cekUbahCatatan, aturanDaftar, cekId, cekValidasi,
} = require('../middleware/validasi');
const { tangani } = require('../utils/respon');

const router = express.Router();

const MODE = ['TANYA', 'RINGKAS'];
const PESAN_MODE = 'Mode harus TANYA atau RINGKAS';
const aturanTanya = [
  teks('mode', 'Mode')
    .isIn(MODE)
    .withMessage(PESAN_MODE)
    .bail()
    .custom((v, { req }) => v === 'TANYA' || req.body.news_id != null || req.body.journal_id != null)
    .withMessage('Mode RINGKAS membutuhkan news_id atau journal_id'),
  teks('user_prompt', 'Pertanyaan')
    .trim()
    .isLength({ min: 5, max: 500 })
    .withMessage('Pertanyaan harus 5–500 karakter'),
  body('news_id')
    .custom((v, { req }) => v == null || req.body.journal_id == null)
    .withMessage('Pilih salah satu: news_id atau journal_id'),
  idKonten('news_id'),
  idKonten('journal_id'),
];

const aturanDaftarRiwayat = [...aturanDaftar(), teksQuery('mode').isIn(MODE).withMessage(PESAN_MODE)];
const aturanUbah = [
  teks('title', 'Judul').trim().isLength({ min: 3, max: 120 }).withMessage('Judul harus 3–120 karakter'),
  ...cekUbahCatatan(),
];
const idRiwayat = cekId('Riwayat tidak ditemukan');

router.use(verifikasiToken);
router.get('/', aturanDaftarRiwayat, cekValidasi, tangani(ai.daftar));
router.get('/:id', idRiwayat, tangani(ai.detail));
router.post('/', aturanTanya, cekValidasi, tangani(ai.muatKonten), batasAlya, tangani(ai.tanya));
router.put('/:id', idRiwayat, aturanUbah, cekValidasi, tangani(ai.ubah));
router.delete('/:id', idRiwayat, tangani(ai.hapus));

module.exports = router;
