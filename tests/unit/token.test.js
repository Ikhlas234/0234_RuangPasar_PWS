const jwt = require('jsonwebtoken');
const { buatPasanganToken, bacaToken, hashToken } = require('../../src/utils/token');

const MENIT = 60;
const HARI = 24 * 60 * MENIT;

describe('token JWT', () => {
  test('access token dan refresh token bisa dibaca kembali menjadi id pengguna', () => {
    const { access_token, refresh_token } = buatPasanganToken(7);
    expect(bacaToken(access_token, 'access')).toBe(7);
    expect(bacaToken(refresh_token, 'refresh')).toBe(7);
  });

  test('access token berlaku 15 menit dan refresh token 7 hari', () => {
    const { access_token, refresh_token } = buatPasanganToken(7);
    const umur = (token) => jwt.decode(token).exp - jwt.decode(token).iat;
    expect(umur(access_token)).toBe(15 * MENIT);
    expect(umur(refresh_token)).toBe(7 * HARI);
  });

  test('kedua jenis token tidak bisa saling menggantikan', () => {
    const { access_token, refresh_token } = buatPasanganToken(7);
    expect(bacaToken(access_token, 'refresh')).toBeNull();
    expect(bacaToken(refresh_token, 'access')).toBeNull();
  });

  test('token yang kedaluwarsa ditolak', () => {
    const token = jwt.sign({ sub: '7', typ: 'access' }, process.env.JWT_SECRET, { expiresIn: -1 });
    expect(bacaToken(token, 'access')).toBeNull();
  });

  test('token dengan kunci lain, tanpa tanda tangan, atau asal ketik ditolak', () => {
    const isi = { sub: '7', typ: 'access' };
    expect(bacaToken(jwt.sign(isi, 'kunci-milik-orang-lain'), 'access')).toBeNull();
    expect(bacaToken(jwt.sign(isi, '', { algorithm: 'none' }), 'access')).toBeNull();
    expect(bacaToken('bukan-token', 'access')).toBeNull();
  });

  test('refresh token selalu berbeda dan yang disimpan hanya hash-nya', () => {
    const pertama = buatPasanganToken(7);
    const kedua = buatPasanganToken(7);
    expect(pertama.refresh_token).not.toBe(kedua.refresh_token);
    expect(pertama.refresh_token_hash).toBe(hashToken(pertama.refresh_token));
    expect(pertama.refresh_token_hash).toMatch(/^[0-9a-f]{64}$/);
  });
});
