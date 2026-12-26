const authService = require('../services/authService');
const { ambilTokenBearer } = require('../utils/token');
const { gagal, tangani } = require('../utils/respon');

// Memeriksa header Authorization: Bearer <access_token>, lalu memasang data akunnya di req.user.
const verifikasiToken = tangani(async (req, res, next) => {
  const token = ambilTokenBearer(req.headers.authorization);
  if (!token) {
    return gagal(res, 401, 'Token akses tidak ditemukan');
  }
  const user = await authService.cariPemilikToken(token);
  if (!user) {
    return gagal(res, 401, 'Token akses tidak valid atau sudah kedaluwarsa');
  }
  req.user = user;
  return next();
});

// Dipasang setelah verifikasiToken, misalnya wajibRole('ADMIN').
function wajibRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return gagal(res, 403, 'Anda tidak memiliki akses ke fitur ini');
    }
    return next();
  };
}

module.exports = { verifikasiToken, wajibRole };
