// Route /api/bookmarks. Setiap pengguna hanya bisa mengakses bookmark miliknya sendiri.
const express = require('express');
const { body } = require('express-validator');
const bookmark = require('../controllers/bookmarkController');
const { verifikasiToken } = require('../middleware/auth');
const {
  teksQuery, idKonten, cekCatatan, cekUbahCatatan, aturanDaftar, cekId, cekValidasi,
} = require('../middleware/validasi');
const { tangani } = require('../utils/respon');

const router = express.Router();

const aturanDaftarBookmark = [
  ...aturanDaftar(),
  teksQuery('type').isIn(['news', 'journal']).withMessage('type harus news atau journal'),
];

const aturanSimpan = [
  body('news_id')
    .custom((_, { req }) => (req.body.news_id == null) !== (req.body.journal_id == null))
    .withMessage('Isi tepat satu: news_id atau journal_id'),
  idKonten('news_id'),
  idKonten('journal_id'),
  cekCatatan(),
];
const idBookmark = cekId('Bookmark tidak ditemukan');

router.use(verifikasiToken);
router.get('/', aturanDaftarBookmark, cekValidasi, tangani(bookmark.daftar));
router.get('/:id', idBookmark, tangani(bookmark.detail));
router.post('/', aturanSimpan, cekValidasi, tangani(bookmark.simpan));
router.put('/:id', idBookmark, cekUbahCatatan(), cekValidasi, tangani(bookmark.ubahCatatan));
router.delete('/:id', idBookmark, tangani(bookmark.hapus));

module.exports = router;
