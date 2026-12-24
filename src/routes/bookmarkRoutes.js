// Route /api/bookmarks. Setiap pengguna hanya bisa mengakses bookmark miliknya sendiri.
const express = require('express');
const bookmark = require('../controllers/bookmarkController');
const { verifikasiToken } = require('../middleware/auth');
const { teksQuery, aturanDaftar, cekId, cekValidasi } = require('../middleware/validasi');
const { tangani } = require('../utils/respon');

const router = express.Router();

const aturanDaftarBookmark = [
  ...aturanDaftar(),
  teksQuery('type').isIn(['news', 'journal']).withMessage('type harus news atau journal'),
];
const idBookmark = cekId('Bookmark tidak ditemukan');

router.use(verifikasiToken);
router.get('/', aturanDaftarBookmark, cekValidasi, tangani(bookmark.daftar));
router.get('/:id', idBookmark, tangani(bookmark.detail));

module.exports = router;
