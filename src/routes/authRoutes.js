// Route /api/auth
const express = require('express');
const auth = require('../controllers/authController');
const { verifikasiToken } = require('../middleware/auth');
const { batasLogin } = require('../middleware/batasPermintaan');
const { teks, cekNama, cekEmail, cekKataSandi, cekMinat, cekValidasi } = require('../middleware/validasi');
const { tangani } = require('../utils/respon');

const router = express.Router();

const aturanRegister = [cekNama(), cekEmail(), cekKataSandi('password', 'Kata sandi'), ...cekMinat()];
const aturanLogin = [
  cekEmail(),
  teks('password', 'Kata sandi').notEmpty().withMessage('Kata sandi wajib diisi'),
];
const aturanRefresh = [
  teks('refresh_token', 'refresh_token').notEmpty().withMessage('refresh_token wajib diisi'),
];

router.post('/register', aturanRegister, cekValidasi, tangani(auth.register));
router.post('/login', batasLogin, aturanLogin, cekValidasi, tangani(auth.login));
router.post('/refresh', aturanRefresh, cekValidasi, tangani(auth.refresh));
router.post('/logout', verifikasiToken, tangani(auth.logout));

module.exports = router;
