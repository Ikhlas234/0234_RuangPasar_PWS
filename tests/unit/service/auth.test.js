// Service diuji tanpa database: repository diganti tiruan.
jest.mock('../../../src/repositories/userRepository');
const userRepository = require('../../../src/repositories/userRepository');
const authService = require('../../../src/services/authService');
const { buatHash } = require('../../../src/utils/sandi');
const { buatPasanganToken, hashToken } = require('../../../src/utils/token');

const AKUN = { id_user: 7, nama_lengkap: 'Dimas', email: 'dimas@example.com', role: 'USER', interests: ['EDUKASI'] };

describe('register', () => {
  test('role selalu USER dan kata sandi tidak disimpan apa adanya', async () => {
    userRepository.buat.mockImplementation(async (data) => ({ ...AKUN, ...data }));
    const hasil = await authService.register({ ...AKUN, password: 'Belajar2026', role: 'ADMIN' });
    const [disimpan] = userRepository.buat.mock.lastCall;
    expect(disimpan.role).toBe('USER');
    expect(JSON.stringify(disimpan)).not.toContain('Belajar2026');
    expect(hasil).not.toHaveProperty('password_hash');
  });
});

describe('login', () => {
  test('berhasil: hash refresh token disimpan, tokennya dikirim', async () => {
    userRepository.cariUntukLogin.mockResolvedValue({ ...AKUN, password_hash: await buatHash('Belajar2026') });
    const hasil = await authService.login({ email: AKUN.email, password: 'Belajar2026' });
    expect(hasil.user).toEqual(AKUN);
    expect(userRepository.simpanRefreshToken).toHaveBeenCalledWith(7, hashToken(hasil.refresh_token));
  });

  test.each([
    ['kata sandi salah', async () => ({ ...AKUN, password_hash: await buatHash('Belajar2026') })],
    ['akun tidak ada', async () => null],
    ['akun Google tanpa kata sandi', async () => ({ ...AKUN, password_hash: null })],
  ])('%s: 401 dan tidak ada token yang disimpan', async (_, cariUntukLogin) => {
    userRepository.cariUntukLogin.mockImplementation(cariUntukLogin);
    await expect(authService.login({ email: AKUN.email, password: 'Salah12345' })).rejects.toMatchObject({
      status: 401, message: 'Email atau kata sandi salah',
    });
    expect(userRepository.simpanRefreshToken).not.toHaveBeenCalled();
  });
});

describe('perbaruiToken', () => {
  const { access_token, refresh_token } = buatPasanganToken(7);

  test('hash lama diganti dengan hash token baru', async () => {
    userRepository.gantiRefreshToken.mockResolvedValue(true);
    const baru = await authService.perbaruiToken(refresh_token);
    expect(userRepository.gantiRefreshToken).toHaveBeenCalledWith(
      7, hashToken(refresh_token), hashToken(baru.refresh_token)
    );
  });

  test('token yang sudah dipakai ditolak', async () => {
    userRepository.gantiRefreshToken.mockResolvedValue(false);
    await expect(authService.perbaruiToken(refresh_token)).rejects.toMatchObject({ status: 401 });
  });

  test('access token ditolak sebelum database disentuh', async () => {
    await expect(authService.perbaruiToken(access_token)).rejects.toMatchObject({ status: 401 });
    expect(userRepository.gantiRefreshToken).not.toHaveBeenCalled();
  });
});
