const jwt = require('jsonwebtoken');
const { sequelize, SANDI, kirim, kosongkanDatabase, buatPengguna, kolomSalah } = require('../bantuan');
const { User } = require('../../src/models');
const { batasLogin } = require('../../src/middleware/batasPermintaan');

const AKUN = { nama_lengkap: 'Dimas Pratama', email: 'dimas@example.com', password: SANDI, interests: ['EDUKASI'] };
const masuk = (email, password = SANDI) => kirim('post', '/auth/login', { isi: { email, password } });
const tukar = (refresh_token) => kirim('post', '/auth/refresh', { isi: { refresh_token } });

beforeEach(async () => {
  batasLogin.resetKey('127.0.0.1');
  await kosongkanDatabase();
});
afterAll(() => sequelize.close());

describe('POST /auth/register', () => {
  const daftar = (perubahan) => kirim('post', '/auth/register', { isi: { ...AKUN, ...perubahan } });

  test('akun baru dibuat dan kata sandi disimpan sebagai hash bcrypt', async () => {
    const res = await daftar();
    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({
      id_user: expect.any(Number), nama_lengkap: 'Dimas Pratama', email: 'dimas@example.com',
      role: 'USER', interests: ['EDUKASI'],
    });
    const { password_hash } = await User.scope('denganRahasia').findOne();
    expect(password_hash).toMatch(/^\$2b\$10\$/);
  });

  test('role ADMIN yang dikirim client diabaikan', async () => {
    const res = await daftar({ role: 'ADMIN' });
    expect(res.body.data.role).toBe('USER');
  });

  test('email yang sudah terdaftar ditolak, huruf besar dianggap sama', async () => {
    await daftar();
    const res = await daftar({ email: 'DIMAS@example.com' });
    expect(res.status).toBe(409);
  });

  test('dua pendaftaran bersamaan dengan email yang sama hanya berhasil satu', async () => {
    const hasil = await Promise.all([daftar(), daftar()]);
    expect(hasil.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await User.count()).toBe(1);
  });

  test.each([
    ['nama terlalu pendek', { nama_lengkap: 'Di' }, 'nama_lengkap'],
    ['format email salah', { email: 'bukan-email' }, 'email'],
    ['email berupa array', { email: ['dimas@example.com'] }, 'email'],
    ['kata sandi terlalu pendek', { password: 'abc123' }, 'password'],
    ['kata sandi tanpa angka', { password: 'tanpaangka' }, 'password'],
    ['kata sandi tanpa huruf', { password: '12345678' }, 'password'],
    ['tanpa minat', { interests: [] }, 'interests'],
    ['minat tidak dikenal', { interests: ['MASAK'] }, 'interests[0]'],
  ])('%s dibalas 400', async (_, perubahan, kolom) => {
    const res = await daftar(perubahan);
    expect(res.status).toBe(400);
    expect(kolomSalah(res)).toEqual([kolom]);
    expect(await User.count()).toBe(0);
  });
});

describe('POST /auth/login', () => {
  test('berhasil dan tokennya bisa dipakai', async () => {
    const { id, email } = await buatPengguna();
    const res = await masuk(email);
    expect(res.status).toBe(200);
    expect(res.body.data.user.id_user).toBe(id);
    const berita = await kirim('get', '/news', { token: res.body.data.access_token });
    expect(berita.status).toBe(200);
  });

  test('kata sandi salah dan email tidak terdaftar dibalas sama', async () => {
    const { email } = await buatPengguna();
    const salahSandi = await masuk(email, 'Salah12345');
    const tidakAda = await masuk('tidakada@example.com');
    expect(salahSandi.status).toBe(401);
    expect(tidakAda.status).toBe(401);
    expect(tidakAda.body).toEqual(salahSandi.body);
  });

  test('akun Google tanpa kata sandi tidak bisa masuk lewat email', async () => {
    const { email } = await buatPengguna({ auth_provider: 'GOOGLE', password_hash: null });
    expect((await masuk(email)).status).toBe(401);
  });

  test('percobaan ke-6 dalam satu menit dibalas 429', async () => {
    const status = [];
    for (let i = 0; i < 6; i += 1) status.push((await masuk('tebak@example.com')).status);
    expect(status).toEqual([401, 401, 401, 401, 401, 429]);
  });
});

describe('POST /auth/refresh dan /auth/logout', () => {
  async function loginBaru() {
    const { email } = await buatPengguna();
    return (await masuk(email)).body.data;
  }

  test('refresh token ditukar dengan pasangan baru dan yang lama hangus', async () => {
    const { refresh_token } = await loginBaru();
    const res = await tukar(refresh_token);
    expect(res.status).toBe(200);
    expect((await tukar(refresh_token)).status).toBe(401);
    expect((await tukar(res.body.data.refresh_token)).status).toBe(200);
  });

  test('refresh token yang dipakai dua kali bersamaan hanya berhasil satu', async () => {
    const { refresh_token } = await loginBaru();
    const hasil = await Promise.all([tukar(refresh_token), tukar(refresh_token)]);
    expect(hasil.map((r) => r.status).sort()).toEqual([200, 401]);
  });

  test('access token tidak bisa dipakai sebagai refresh token', async () => {
    const { access_token } = await loginBaru();
    expect((await tukar(access_token)).status).toBe(401);
  });

  test('refresh token yang tidak dikirim dibalas 400', async () => {
    expect((await tukar()).status).toBe(400);
  });

  test('setelah logout, refresh token tidak berlaku lagi', async () => {
    const { access_token, refresh_token } = await loginBaru();
    expect((await kirim('post', '/auth/logout', { token: access_token })).status).toBe(200);
    expect((await tukar(refresh_token)).status).toBe(401);
  });
});

describe('access token', () => {
  test('yang kedaluwarsa dibalas 401', async () => {
    const { id } = await buatPengguna();
    const token = jwt.sign({ sub: String(id), typ: 'access' }, process.env.JWT_SECRET, { expiresIn: -1 });
    expect((await kirim('get', '/news', { token })).status).toBe(401);
  });

  test('milik akun yang sudah dihapus dibalas 401', async () => {
    const { id, token } = await buatPengguna();
    await User.destroy({ where: { id_user: id } });
    expect((await kirim('get', '/news', { token })).status).toBe(401);
  });

  test('perubahan role langsung berlaku tanpa login ulang', async () => {
    const { id, token } = await buatPengguna({ role: 'ADMIN' });
    expect((await kirim('get', '/users', { token })).status).toBe(200);
    await User.update({ role: 'USER' }, { where: { id_user: id }, validate: false });
    expect((await kirim('get', '/users', { token })).status).toBe(403);
  });
});
