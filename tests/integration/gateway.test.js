const http = require('http');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const { app, sequelize, SANDI, kirim, kosongkanDatabase, buatPengguna, buatBerita } = require('../bantuan');
const { dokumen } = require('../persiapan/kontrak');
const { buatGateway } = require('../../gateway/app');
const { daftarLayanan } = require('../../gateway/layanan');
const { PUBLIK } = require('../../gateway/pemeriksaan');
const { buatPasanganToken } = require('../../src/utils/token');

const { access_token, refresh_token } = buatPasanganToken(7);
const server = [];

// Menjalankan server di port kosong dan mengembalikan alamatnya.
async function nyalakan(aplikasi) {
  const s = http.createServer(aplikasi);
  server.push(s);
  await new Promise((siap) => { s.listen(0, '127.0.0.1', siap); });
  return `http://127.0.0.1:${s.address().port}`;
}

afterAll(async () => {
  for (const s of server) {
    s.closeAllConnections();
    s.close();
  }
  await sequelize.close();
});

describe('pemeriksaan dan penerusan dengan layanan tiruan', () => {
  let gateway;
  let diterima;
  let catat;

  // Layanan tiruan mencatat permintaan yang sampai kepadanya, lalu menjawab dengan namanya.
  const layananTiruan = (nama) => nyalakan(async (req, res) => {
    let isi = '';
    for await (const potongan of req) isi += potongan;
    diterima.push({ nama, method: req.method, url: req.url, headers: req.headers, isi });
    if (req.url.includes('lambat')) return;
    res.writeHead(201, { 'Content-Type': 'application/json', 'X-Dari': nama });
    res.end(JSON.stringify({ nama }));
  });

  let url;
  beforeAll(async () => {
    url = { URL_LAYANAN_UTAMA: await layananTiruan('utama'), URL_LAYANAN_ALYA: await layananTiruan('alya') };
  });
  beforeEach(() => {
    diterima = [];
    catat = jest.fn();
    gateway = buatGateway({ layanan: daftarLayanan(url), batasWaktuMs: 300, catat });
  });

  const minta = (method, alamat, token = access_token) => {
    const permintaan = request(gateway)[method](alamat);
    return token ? permintaan.set('Authorization', `Bearer ${token}`) : permintaan;
  };

  test.each([
    ['/api/ai/discussions', 'alya'],
    ['/api/ai/discussions/5', 'alya'],
    ['/API/AI/discussions', 'alya'],
    ['/api/aibon', 'utama'],
    ['/api/news', 'utama'],
    ['/api/users/1', 'utama'],
    ['/api-docs', 'utama'],
    ['/openapi.json', 'utama'],
  ])('%s diteruskan ke layanan %s', async (alamat, nama) => {
    const res = await minta('get', alamat);
    expect(res.status).toBe(201);
    expect(res.headers['x-dari']).toBe(nama);
    expect(diterima.map((d) => d.nama)).toEqual([nama]);
  });

  test('method, parameter, header, dan isi sampai tanpa berubah', async () => {
    await minta('put', '/api/news/5?a=1&b=dua%20kata').send({ title: 'Judul é' });
    expect(diterima[0]).toMatchObject({ method: 'PUT', url: '/api/news/5?a=1&b=dua%20kata' });
    expect(diterima[0].headers.authorization).toBe(`Bearer ${access_token}`);
    expect(JSON.parse(diterima[0].isi)).toEqual({ title: 'Judul é' });
  });

  test('alamat yang tidak dikenal dibalas 404 tanpa diteruskan', async () => {
    expect((await minta('get', '/admin.php')).status).toBe(404);
    expect(diterima).toEqual([]);
  });

  test('alamat utama diarahkan ke Swagger', async () => {
    const res = await minta('get', '/');
    expect(res.headers.location).toBe('/api-docs');
  });

  test.each([
    ['tanpa token', null],
    ['token rusak', 'abc'],
    ['refresh token', refresh_token],
    ['token kedaluwarsa', jwt.sign({ sub: '7', typ: 'access' }, process.env.JWT_SECRET, { expiresIn: -1 })],
    ['token dengan kunci lain', jwt.sign({ sub: '7', typ: 'access' }, 'kunci-milik-orang-lain')],
  ])('%s dibalas 401 tanpa diteruskan', async (_, token) => {
    const res = await minta('get', '/api/news', token);
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(diterima).toEqual([]);
  });

  test('endpoint tanpa token sama dengan yang tertulis di dokumentasi OpenAPI', () => {
    const terbuka = Object.entries(dokumen.paths).flatMap(([alamat, isi]) =>
      Object.entries(isi)
        .filter(([, operasi]) => operasi.security.length === 0)
        .map(([method]) => `${method.toUpperCase()} /api${alamat}`)
    );
    expect([...PUBLIK].sort()).toEqual(terbuka.sort());
  });

  test.each(PUBLIK)('%s diteruskan tanpa token', async (endpoint) => {
    const [method, alamat] = endpoint.split(' ');
    expect((await minta(method.toLowerCase(), alamat, null)).status).toBe(201);
  });

  test('permintaan ke-101 dalam satu menit dibalas 429, IP lain tidak terpengaruh', async () => {
    const dari = (ip) => minta('get', '/api/news').set('X-Forwarded-For', ip);
    const hasil = await Promise.all(Array.from({ length: 101 }, () => dari('10.0.0.1')));
    expect(hasil.filter((r) => r.status === 201)).toHaveLength(100);
    expect(hasil.filter((r) => r.status === 429)).toHaveLength(1);
    expect(diterima).toHaveLength(100);
    expect((await dari('10.0.0.2')).status).toBe(201);
  });

  test('permintaan ke-21 ke /api/auth dibalas 429, fitur lain tetap bisa dipakai', async () => {
    const hasil = await Promise.all(Array.from({ length: 21 }, () => minta('post', '/api/auth/register', null)));
    expect(hasil.filter((r) => r.status === 429)).toHaveLength(1);
    expect((await minta('get', '/api/news')).status).toBe(201);
  });

  test('IP yang dipalsukan pengunjung tidak diteruskan ke layanan', async () => {
    // Nilai paling kanan ditambahkan reverse proxy, sisanya kiriman pengunjung.
    await minta('get', '/api/news').set('X-Forwarded-For', '1.1.1.1, 10.0.0.9');
    expect(diterima[0].headers['x-forwarded-for']).toBe('10.0.0.9');
  });

  test('layanan yang mati dibalas 502 dan layanan lain tetap berjalan', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const layanan = daftarLayanan({ ...url, URL_LAYANAN_ALYA: 'http://127.0.0.1:1' });
    gateway = buatGateway({ layanan, catat });
    const res = await minta('get', '/api/ai/discussions');
    expect(res.status).toBe(502);
    expect(res.text).not.toContain('127.0.0.1');
    expect((await minta('get', '/api/news')).status).toBe(201);
  });

  test('layanan yang terlalu lama menjawab dibalas 504', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    expect((await minta('get', '/api/news/lambat')).status).toBe(504);
  });

  test('log mencatat hasil dan tujuan, tanpa isi parameter', async () => {
    await minta('get', '/api/news?q=rahasia');
    await minta('get', '/api/news', null);
    const [diteruskan, ditolak] = catat.mock.calls.flat();
    expect(diteruskan).toMatch(/^GET \/api\/news 201 \d+ms -> utama$/);
    expect(ditolak).toMatch(/^GET \/api\/news 401 \d+ms -> dijawab gateway$/);
  });
});

describe('alur lengkap: client -> gateway -> API -> database', () => {
  let lewat;
  beforeAll(async () => {
    const URL_LAYANAN_UTAMA = await nyalakan(app);
    lewat = buatGateway({ layanan: daftarLayanan({ URL_LAYANAN_UTAMA }), catat: () => {} });
  });
  beforeEach(kosongkanDatabase);

  test('daftar, login, membaca berita, lalu menyimpan bookmark', async () => {
    const { id_news } = await buatBerita(await buatPengguna({ role: 'ADMIN' }));
    const akun = { nama_lengkap: 'Dimas Pratama', email: 'dimas@example.com', password: SANDI, interests: ['EDUKASI'] };
    expect((await kirim('post', '/auth/register', { lewat, isi: akun })).status).toBe(201);
    const masuk = await kirim('post', '/auth/login', { lewat, isi: { email: akun.email, password: SANDI } });
    const token = masuk.body.data.access_token;
    expect((await kirim('get', '/news', { lewat, token })).body.meta.total).toBe(1);
    expect((await kirim('post', '/bookmarks', { lewat, token, isi: { news_id: id_news } })).status).toBe(201);
    expect((await kirim('get', '/bookmarks', { lewat, token })).body.meta.total).toBe(1);
  });

  test('role tetap diperiksa oleh API: USER tidak bisa membuka daftar pengguna', async () => {
    const { token } = await buatPengguna();
    expect((await kirim('get', '/users', { lewat, token })).status).toBe(403);
  });

  test('batas 5 percobaan login dihitung per pengunjung, bukan untuk semua orang di balik gateway', async () => {
    const masuk = (ip) => request(lewat).post('/api/auth/login').set('X-Forwarded-For', ip)
      .send({ email: 'tebak@example.com', password: 'Salah12345' });
    const status = [];
    for (let i = 0; i < 6; i += 1) status.push((await masuk('10.0.0.1')).status);
    expect(status).toEqual([401, 401, 401, 401, 401, 429]);
    expect((await masuk('10.0.0.2')).status).toBe(401);
  });
});
