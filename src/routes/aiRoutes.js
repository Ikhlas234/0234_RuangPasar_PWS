// Route /api/ai/discussions. Setiap pengguna hanya bisa mengakses riwayat miliknya sendiri.
const express = require('express');
const { body } = require('express-validator');
const ai = require('../controllers/aiController');
const { verifikasiToken } = require('../middleware/auth');
const { batasAlya } = require('../middleware/batasPermintaan');
const { teks, idKonten, cekValidasi } = require('../middleware/validasi');
const { tangani } = require('../utils/respon');

const router = express.Router();

const aturanTanya = [
  teks('mode', 'Mode')
    .isIn(['TANYA', 'RINGKAS'])
    .withMessage('Mode harus TANYA atau RINGKAS')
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

router.use(verifikasiToken);
router.post('/', aturanTanya, cekValidasi, tangani(ai.muatKonten), batasAlya, tangani(ai.tanya));

module.exports = router;
