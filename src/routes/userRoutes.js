// Route /api/users. Semuanya khusus ADMIN.
const express = require('express');
const user = require('../controllers/userController');
const { verifikasiToken, wajibRole } = require('../middleware/auth');
const { teksQuery, aturanDaftar, cekId, cekValidasi } = require('../middleware/validasi');
const { tangani } = require('../utils/respon');

const router = express.Router();

const ROLE = ['USER', 'ADMIN'];
const PESAN_ROLE = 'Role harus USER atau ADMIN';
const aturanDaftarPengguna = [...aturanDaftar(), teksQuery('role').isIn(ROLE).withMessage(PESAN_ROLE)];
const idPengguna = cekId('Pengguna tidak ditemukan');

router.use(verifikasiToken, wajibRole('ADMIN'));
router.get('/', aturanDaftarPengguna, cekValidasi, tangani(user.daftar));
router.get('/:id', idPengguna, tangani(user.detail));

module.exports = router;
