// Route /api/users. Semuanya khusus ADMIN.
const express = require('express');
const user = require('../controllers/userController');
const { verifikasiToken, wajibRole } = require('../middleware/auth');
const {
  teks, teksQuery, cekNama, cekEmail, cekKataSandi, cekMinat, aturanDaftar, cekId, cekValidasi,
} = require('../middleware/validasi');
const { tangani } = require('../utils/respon');

const router = express.Router();

const ROLE = ['USER', 'ADMIN'];
const PESAN_ROLE = 'Role harus USER atau ADMIN';
const aturanDaftarPengguna = [...aturanDaftar(), teksQuery('role').isIn(ROLE).withMessage(PESAN_ROLE)];
const aturanUbah = [cekNama(), cekEmail(), teks('role', 'Role').isIn(ROLE).withMessage(PESAN_ROLE), ...cekMinat()];
const aturanBuat = [...aturanUbah, cekKataSandi('password', 'Kata sandi')];
const idPengguna = cekId('Pengguna tidak ditemukan');

router.use(verifikasiToken, wajibRole('ADMIN'));
router.get('/', aturanDaftarPengguna, cekValidasi, tangani(user.daftar));
router.get('/:id', idPengguna, tangani(user.detail));
router.post('/', aturanBuat, cekValidasi, tangani(user.buat));
router.put('/:id', idPengguna, aturanUbah, cekValidasi, tangani(user.ubah));
router.delete('/:id', idPengguna, tangani(user.hapus));

module.exports = router;
