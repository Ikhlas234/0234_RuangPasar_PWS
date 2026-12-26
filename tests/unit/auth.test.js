// Middleware diuji tanpa database: model User diganti tiruan.
jest.mock('../../src/models', () => ({ User: { findByPk: jest.fn() } }));
const { User } = require('../../src/models');
const { verifikasiToken, wajibRole } = require('../../src/middleware/auth');
const { buatPasanganToken } = require('../../src/utils/token');

function jalankan(middleware, req) {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  const next = jest.fn();
  return Promise.resolve(middleware(req, res, next)).then(() => ({ res, next }));
}

describe('verifikasiToken', () => {
  const { access_token, refresh_token } = buatPasanganToken(7);

  test('token benar: data pengguna dipasang di req.user', async () => {
    const user = { id_user: 7, role: 'USER' };
    User.findByPk.mockResolvedValue(user);
    const req = { headers: { authorization: `Bearer ${access_token}` } };
    const { next } = await jalankan(verifikasiToken, req);
    expect(User.findByPk).toHaveBeenCalledWith(7);
    expect(req.user).toBe(user);
    expect(next).toHaveBeenCalledWith();
  });

  test.each([
    ['tanpa header', undefined],
    ['skema bukan Bearer', `Basic ${access_token}`],
    ['Bearer tanpa token', 'Bearer'],
    ['token rusak', 'Bearer abc'],
    ['memakai refresh token', `Bearer ${refresh_token}`],
  ])('%s ditolak dengan 401', async (_, authorization) => {
    User.findByPk.mockResolvedValue({ id_user: 7 });
    const { res, next } = await jalankan(verifikasiToken, { headers: { authorization } });
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('akun yang sudah dihapus ditolak walaupun token masih berlaku', async () => {
    User.findByPk.mockResolvedValue(null);
    const { res } = await jalankan(verifikasiToken, { headers: { authorization: `Bearer ${access_token}` } });
    expect(res.status).toHaveBeenCalledWith(401);
  });
});

describe('wajibRole', () => {
  test('role yang sesuai boleh lanjut', async () => {
    const { next } = await jalankan(wajibRole('ADMIN'), { user: { role: 'ADMIN' } });
    expect(next).toHaveBeenCalled();
  });

  test('role lain ditolak dengan 403', async () => {
    const { res, next } = await jalankan(wajibRole('ADMIN'), { user: { role: 'USER' } });
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});
