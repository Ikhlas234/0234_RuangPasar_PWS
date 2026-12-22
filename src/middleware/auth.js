const { User } = require('../models');
const { bacaToken } = require('../utils/token');
const { gagal, tangani } = require('../utils/respon');

// Memeriksa header Authorization: Bearer <access_token>.
// Akun dan role dibaca dari database, bukan dari isi token, supaya akun yang dihapus
// atau role yang diubah langsung berlaku tanpa menunggu token kedaluwarsa.
const verifikasiToken = tangani(async (req, res, next) => {
  const [skema, token] = (req.headers.authorization || '').split(' ');
  if (skema !== 'Bearer' || !token) {
    return gagal(res, 401, 'Token akses tidak ditemukan');
  }
  const id = bacaToken(token, 'access');
  const user = id && (await User.findByPk(id));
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
