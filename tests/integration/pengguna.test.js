const { sequelize, SANDI, kirim, kosongkanDatabase, buatPengguna, buatBerita, kolomSalah } = require('../bantuan');

const FORM = {
  nama_lengkap: 'Rina Lestari', email: 'rina@example.com', role: 'USER', interests: ['EDUKASI', 'EDUKASI'],
};
let admin;
let user;

beforeEach(async () => {
  await kosongkanDatabase();
  admin = await buatPengguna({ role: 'ADMIN', nama_lengkap: 'Nadia Putri' });
  user = await buatPengguna({ nama_lengkap: 'Dimas Pratama' });
});
afterAll(() => sequelize.close());

const oleh = (method, alamat, isi) => kirim(method, alamat, { token: admin.token, isi });

describe('kelola pengguna oleh ADMIN', () => {
  test('menambah ADMIN baru yang langsung bisa login', async () => {
    const res = await oleh('post', '/users', { ...FORM, role: 'ADMIN', password: SANDI });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ role: 'ADMIN', interests: ['EDUKASI'], auth_provider: 'EMAIL' });
    const masuk = await kirim('post', '/auth/login', { isi: { email: FORM.email, password: SANDI } });
    expect(masuk.status).toBe(200);
  });

  test('daftar bisa dicari dan disaring', async () => {
    const nama = (res) => res.body.data.map((u) => u.nama_lengkap);
    expect(nama(await oleh('get', '/users'))).toEqual(['Dimas Pratama', 'Nadia Putri']);
    expect(nama(await oleh('get', '/users?q=dimas'))).toEqual(['Dimas Pratama']);
    expect(nama(await oleh('get', '/users?role=ADMIN'))).toEqual(['Nadia Putri']);
  });

  test('mengubah data pengguna', async () => {
    const res = await oleh('put', `/users/${user.id}`, FORM);
    expect(res.status).toBe(200);
    const detail = await oleh('get', `/users/${user.id}`);
    expect(detail.body.data).toMatchObject({ nama_lengkap: 'Rina Lestari', email: 'rina@example.com' });
  });

  test('menghapus pengguna', async () => {
    expect((await oleh('delete', `/users/${user.id}`)).status).toBe(200);
    expect((await oleh('get', `/users/${user.id}`)).status).toBe(404);
  });

  test('pengguna yang tidak ada dibalas 404', async () => {
    expect((await oleh('put', '/users/999', FORM)).status).toBe(404);
    expect((await oleh('delete', '/users/999')).status).toBe(404);
  });

  test('data yang salah dibalas 400', async () => {
    const res = await oleh('post', '/users', { ...FORM, role: 'BOS', password: 'pendek' });
    expect(res.status).toBe(400);
    expect(kolomSalah(res)).toEqual(['role', 'password']);
  });
});

describe('perubahan yang dicegah dengan 409', () => {
  test('email yang sudah dipakai akun lain', async () => {
    const isi = { ...FORM, email: admin.email };
    expect((await oleh('post', '/users', { ...isi, password: SANDI })).status).toBe(409);
    expect((await oleh('put', `/users/${user.id}`, isi)).status).toBe(409);
  });

  test('ADMIN menurunkan role atau menghapus akunnya sendiri', async () => {
    expect((await oleh('put', `/users/${admin.id}`, FORM)).status).toBe(409);
    expect((await oleh('delete', `/users/${admin.id}`)).status).toBe(409);
  });

  test('menghapus penulis yang beritanya masih ada', async () => {
    const penulis = await buatPengguna({ role: 'ADMIN' });
    await buatBerita(penulis);
    expect((await oleh('delete', `/users/${penulis.id}`)).status).toBe(409);
    expect((await oleh('get', `/users/${penulis.id}`)).status).toBe(200);
  });
});
