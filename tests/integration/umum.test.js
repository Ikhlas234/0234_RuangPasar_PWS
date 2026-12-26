// Hal yang berlaku untuk seluruh API: status server, dokumentasi, dan perlindungan endpoint.
const request = require('supertest');
const { app, sequelize, kirim, kosongkanDatabase, buatPengguna } = require('../bantuan');
const { User } = require('../../src/models');
const { dokumen } = require('../persiapan/kontrak');

beforeAll(kosongkanDatabase);
afterAll(() => sequelize.close());

describe('status server', () => {
  test('200 bila database terhubung', async () => {
    const res = await kirim('get', '/status');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ database: 'terhubung' });
  });

  test('503 bila database mati, tanpa membocorkan penyebabnya', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(sequelize, 'authenticate').mockRejectedValue(new Error('password salah'));
    const res = await kirim('get', '/status');
    expect(res.status).toBe(503);
    expect(res.text).not.toContain('password');
  });
});

describe('permintaan yang salah', () => {
  test('alamat yang tidak ada dibalas 404 dalam bentuk JSON', async () => {
    const res = await request(app).get('/api/tidak-ada');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ success: false, message: 'Endpoint tidak ditemukan', data: null });
  });

  test('JSON yang rusak dibalas 400', async () => {
    const res = await request(app).post('/api/auth/login').type('json').send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Format JSON tidak valid');
  });

  test('data yang terlalu besar dibalas 413', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a'.repeat(200 * 1024) });
    expect(res.status).toBe(413);
  });
});

describe('kesalahan yang tidak terduga', () => {
  test('gangguan database di tengah proses dibalas 500 tanpa detailnya', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(User, 'create').mockRejectedValue(new Error('koneksi terputus'));
    const isi = {
      nama_lengkap: 'Dimas Pratama', email: 'dimas@example.com', password: 'Belajar2026', interests: ['EDUKASI'],
    };
    const res = await kirim('post', '/auth/register', { isi });
    expect(res.status).toBe(500);
    expect(res.body.message).toBe('Terjadi kesalahan pada server');
  });
});

describe('dokumentasi', () => {
  test('alamat utama diarahkan ke Swagger', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/api-docs');
  });

  test('halaman Swagger dan dokumen OpenAPI bisa dibuka', async () => {
    const halaman = await request(app).get('/api-docs');
    expect(halaman.status).toBe(200);
    expect(halaman.headers['content-security-policy']).toContain('https://cdn.jsdelivr.net');
    const json = await request(app).get('/openapi.json');
    expect(json.body.openapi).toBe('3.0.3');
  });
});

// Daftar endpoint diambil dari dokumen OpenAPI, jadi endpoint baru otomatis ikut diuji.
describe('perlindungan endpoint', () => {
  const semua = Object.entries(dokumen.paths).flatMap(([pola, isi]) =>
    Object.entries(isi).map(([method, operasi]) => ({ method, alamat: pola.replace('{id}', '1'), operasi }))
  );
  const butuhLogin = semua.filter(({ operasi }) => operasi.security.length > 0);
  const khususAdmin = semua.filter(({ operasi }) => operasi.responses[403]);

  test('hanya status, register, login, dan refresh yang terbuka tanpa login', () => {
    const terbuka = semua.filter((e) => !butuhLogin.includes(e)).map((e) => e.alamat);
    expect(terbuka).toEqual(['/status', '/auth/register', '/auth/login', '/auth/refresh']);
  });

  test.each(butuhLogin)('$method $alamat tanpa token dibalas 401', async ({ method, alamat }) => {
    expect((await kirim(method, alamat)).status).toBe(401);
  });

  test.each(khususAdmin)('$method $alamat oleh USER dibalas 403', async ({ method, alamat }) => {
    const { token } = await buatPengguna();
    expect((await kirim(method, alamat, { token })).status).toBe(403);
  });
});
