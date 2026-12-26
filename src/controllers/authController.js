const authService = require('../services/authService');
const { sukses } = require('../utils/respon');

// POST /api/auth/register
async function register(req, res) {
  return sukses(res, 201, 'Registrasi berhasil, silakan masuk', await authService.register(req.body));
}

// POST /api/auth/login
async function login(req, res) {
  return sukses(res, 200, 'Login berhasil', await authService.login(req.body));
}

// POST /api/auth/refresh
async function refresh(req, res) {
  return sukses(res, 200, 'Token berhasil diperbarui', await authService.perbaruiToken(req.body.refresh_token));
}

// POST /api/auth/logout
async function logout(req, res) {
  await authService.logout(req.user.id_user);
  return sukses(res, 200, 'Logout berhasil');
}

module.exports = { register, login, refresh, logout };
