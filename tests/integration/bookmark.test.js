const { sequelize, kirim, kosongkanDatabase, buatPengguna, buatBerita, buatJurnal } = require('../bantuan');

let admin;
let user;
let berita;
let jurnal;

beforeEach(async () => {
  await kosongkanDatabase();
  admin = await buatPengguna({ role: 'ADMIN' });
  user = await buatPengguna();
  berita = await buatBerita(admin, { title: 'Berita Obligasi Ritel' });
  jurnal = await buatJurnal(admin, { title: 'Jurnal Saham Teknologi' });
});
afterAll(() => sequelize.close());

const simpan = (isi, token = user.token) => kirim('post', '/bookmarks', { token, isi });
const daftar = (query = '') => kirim('get', `/bookmarks?${query}`, { token: user.token });

describe('menyimpan bookmark', () => {
  test('berita disimpan beserta catatan', async () => {
    const res = await simpan({ news_id: berita.id_news, personal_note: '  Baca lagi  ' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      type: 'news', personal_note: 'Baca lagi', konten: { title: 'Berita Obligasi Ritel' },
    });
  });

  test('jurnal disimpan tanpa catatan', async () => {
    const res = await simpan({ journal_id: jurnal.id_journal });
    expect(res.body.data).toMatchObject({ type: 'journal', personal_note: null, konten: { edition: 'PAGI' } });
  });

  test('konten yang sama tidak bisa disimpan dua kali, tetapi pengguna lain tetap bisa', async () => {
    const isi = { news_id: berita.id_news };
    expect((await simpan(isi)).status).toBe(201);
    expect((await simpan(isi)).status).toBe(409);
    expect((await simpan(isi, admin.token)).status).toBe(201);
  });

  test('konten yang tidak ada dibalas 404', async () => {
    expect((await simpan({ news_id: 999 })).status).toBe(404);
  });

  test.each([
    ['tanpa konten', {}],
    ['dua konten sekaligus', { news_id: 1, journal_id: 1 }],
    ['id berupa teks', { news_id: '1' }],
    ['catatan terlalu panjang', { news_id: 1, personal_note: 'a'.repeat(2001) }],
  ])('%s dibalas 400', async (_, isi) => {
    expect((await simpan(isi)).status).toBe(400);
  });
});

describe('daftar bookmark', () => {
  beforeEach(async () => {
    await simpan({ news_id: berita.id_news });
    await simpan({ journal_id: jurnal.id_journal, personal_note: 'untuk ujian' });
    await simpan({ news_id: berita.id_news }, admin.token);
  });

  test('hanya menampilkan milik sendiri', async () => {
    expect((await daftar()).body.meta.total).toBe(2);
  });

  test.each([
    ['type=news', 'news'],
    ['type=journal', 'journal'],
    ['q=obligasi', 'news'],
    ['q=teknologi', 'journal'],
    ['q=ujian', 'journal'],
  ])('?%s menampilkan satu %s', async (query, type) => {
    const res = await daftar(query);
    expect(res.body.data.map((b) => b.type)).toEqual([type]);
  });
});

describe('bookmark yang sudah ada', () => {
  let alamat;
  beforeEach(async () => {
    const res = await simpan({ news_id: berita.id_news, personal_note: 'Catatan lama' });
    alamat = `/bookmarks/${res.body.data.id_bookmark}`;
  });
  const lihat = () => kirim('get', alamat, { token: user.token });

  test('catatan bisa diubah dan dikosongkan', async () => {
    const ubah = (personal_note) => kirim('put', alamat, { token: user.token, isi: { personal_note } });
    expect((await ubah('Catatan baru')).status).toBe(200);
    expect((await lihat()).body.data.personal_note).toBe('Catatan baru');
    await ubah(null);
    expect((await lihat()).body.data.personal_note).toBeNull();
  });

  test('catatan yang tidak dikirim dibalas 400 supaya isi lama tidak hilang', async () => {
    expect((await kirim('put', alamat, { token: user.token, isi: {} })).status).toBe(400);
    expect((await lihat()).body.data.personal_note).toBe('Catatan lama');
  });

  test('milik orang lain dianggap tidak ada, bahkan untuk ADMIN', async () => {
    const { token } = admin;
    expect((await kirim('get', alamat, { token })).status).toBe(404);
    expect((await kirim('put', alamat, { token, isi: { personal_note: 'x' } })).status).toBe(404);
    expect((await kirim('delete', alamat, { token })).status).toBe(404);
    expect((await lihat()).body.data.personal_note).toBe('Catatan lama');
  });

  test('bisa dihapus', async () => {
    expect((await kirim('delete', alamat, { token: user.token })).status).toBe(200);
    expect((await lihat()).status).toBe(404);
  });

  test('ikut terhapus saat beritanya dihapus', async () => {
    await kirim('delete', `/news/${berita.id_news}`, { token: admin.token });
    expect((await lihat()).status).toBe(404);
  });
});
