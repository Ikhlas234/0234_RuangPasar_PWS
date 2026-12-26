// Berita dan jurnal punya lima endpoint yang sama, jadi diuji dengan daftar test yang sama.
const {
  sequelize, FORM_BERITA, FORM_JURNAL, kirim, kosongkanDatabase, buatPengguna, buatBerita, buatJurnal, kolomSalah,
} = require('../bantuan');

let admin;
let user;

beforeEach(async () => {
  await kosongkanDatabase();
  admin = await buatPengguna({ role: 'ADMIN', nama_lengkap: 'Nadia Putri' });
  user = await buatPengguna({ interests: ['REKSADANA'] });
});
afterAll(() => sequelize.close());

const GAMBAR = 'https://example.com/gambar.jpg';

describe.each([
  {
    alamat: '/news', id: 'id_news', form: FORM_BERITA, buat: buatBerita,
    rujukan: 'news_id', gambar: 'image_url',
    opsional: { image_url: GAMBAR, source_url: 'https://example.com/sumber', tag_label: 'Belajar', is_featured: true },
  },
  {
    alamat: '/journals', id: 'id_journal', form: FORM_JURNAL, buat: buatJurnal,
    rujukan: 'journal_id', gambar: 'cover_image_url',
    opsional: { cover_image_url: GAMBAR, is_featured: true },
  },
])('CRUD $alamat', ({ alamat, id, form, buat, rujukan, gambar, opsional }) => {
  const judul = (res) => res.body.data.map((k) => k.title);
  const cari = (query) => kirim('get', `${alamat}?${query}`, { token: user.token });

  test('ADMIN menambah konten; penulis dan lama baca ditentukan server', async () => {
    const isi = { ...form, content: 'kata '.repeat(201), read_minutes: 99, created_by: user.id };
    const res = await kirim('post', alamat, { token: admin.token, isi });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      title: form.title, penulis: 'Nadia Putri', read_minutes: 2, is_featured: false, bookmark_id: null,
    });
  });

  test('semua kolom form tersimpan, dan yang opsional bisa dikosongkan dengan null', async () => {
    const { token } = admin;
    const isi = { ...form, ...opsional };
    const baru = await kirim('post', alamat, { token, isi });
    const lihat = async () => (await kirim('get', `${alamat}/${baru.body.data[id]}`, { token })).body.data;
    expect(await lihat()).toMatchObject(isi);
    await kirim('put', `${alamat}/${baru.body.data[id]}`, { token, isi: { ...isi, [gambar]: null } });
    expect(await lihat()).toMatchObject({ ...isi, [gambar]: null });
  });

  test('USER bisa membaca detail', async () => {
    const konten = await buat(admin);
    const res = await kirim('get', `${alamat}/${konten[id]}`, { token: user.token });
    expect(res.status).toBe(200);
    expect(res.body.data.content).toBe(form.content);
  });

  test('ADMIN mengubah konten', async () => {
    const konten = await buat(admin);
    const isi = { ...form, title: 'Judul yang Sudah Diperbarui' };
    const res = await kirim('put', `${alamat}/${konten[id]}`, { token: admin.token, isi });
    expect(res.status).toBe(200);
    const detail = await kirim('get', `${alamat}/${konten[id]}`, { token: user.token });
    expect(detail.body.data.title).toBe('Judul yang Sudah Diperbarui');
  });

  test('ADMIN menghapus konten, lalu konten tidak ditemukan lagi', async () => {
    const konten = await buat(admin);
    const hapus = () => kirim('delete', `${alamat}/${konten[id]}`, { token: admin.token });
    expect((await hapus()).status).toBe(200);
    expect((await hapus()).status).toBe(404);
  });

  test.each(['999', '0', '-1', 'abc', '99999999999'])('id %s dibalas 404', async (idSalah) => {
    const { token } = admin;
    expect((await kirim('get', `${alamat}/${idSalah}`, { token })).status).toBe(404);
    expect((await kirim('put', `${alamat}/${idSalah}`, { token, isi: form })).status).toBe(404);
  });

  test.each([
    ['judul terlalu pendek', { title: 'Pendek' }, 'title'],
    ['kategori tidak dikenal', { category: 'MASAK' }, 'category'],
    ['ringkasan terlalu panjang', { summary: 'a'.repeat(301) }, 'summary'],
    ['isi terlalu pendek', { content: 'Terlalu pendek' }, 'content'],
    ['is_featured bukan boolean', { is_featured: 'ya' }, 'is_featured'],
    ['alamat gambar memakai javascript:', { [gambar]: 'javascript:alert(1)' }, gambar],
  ])('%s dibalas 400', async (_, perubahan, kolom) => {
    const res = await kirim('post', alamat, { token: admin.token, isi: { ...form, ...perubahan } });
    expect(res.status).toBe(400);
    expect(kolomSalah(res)).toEqual([kolom]);
  });

  test('pencarian tidak membedakan huruf besar dan memeriksa judul, ringkasan, dan isi', async () => {
    await buat(admin, { title: 'Obligasi Negara Terbaru' });
    await buat(admin, { title: 'Konten Kedua', summary: 'Membahas OBLIGASI ritel.' });
    await buat(admin, { title: 'Konten Ketiga', content: 'Isi tentang obligasi daerah.' });
    await buat(admin, { title: 'Tidak Berkaitan' });
    const res = await cari('q=obligasi');
    expect(judul(res).sort()).toEqual(['Konten Kedua', 'Konten Ketiga', 'Obligasi Negara Terbaru']);
    expect(res.body.meta.total).toBe(3);
  });

  test('tanda % dicari sebagai huruf biasa', async () => {
    await buat(admin, { title: 'Bunga Naik 5% Tahun Ini' });
    await buat(admin, { title: 'Bunga Tetap Tahun Ini' });
    expect(judul(await cari('q=%25'))).toEqual(['Bunga Naik 5% Tahun Ini']);
  });

  test('penyaringan kategori, urutan, dan halaman', async () => {
    await buat(admin, { title: 'Konten Pertama', read_minutes: 3, created_at: new Date('2026-12-01') });
    await buat(admin, { title: 'Konten Kedua', read_minutes: 1, created_at: new Date('2026-12-02') });
    await buat(admin, {
      title: 'Konten Ketiga', read_minutes: 2, category: 'EKONOMI_MAKRO', created_at: new Date('2026-12-03'),
    });
    expect(judul(await cari(''))).toEqual(['Konten Ketiga', 'Konten Kedua', 'Konten Pertama']);
    expect(judul(await cari('sort=terlama'))).toEqual(['Konten Pertama', 'Konten Kedua', 'Konten Ketiga']);
    expect(judul(await cari('sort=tersingkat'))).toEqual(['Konten Kedua', 'Konten Ketiga', 'Konten Pertama']);
    expect(judul(await cari('category=EKONOMI_MAKRO'))).toEqual(['Konten Ketiga']);
    const halaman2 = await cari('page=2&limit=2');
    expect(judul(halaman2)).toEqual(['Konten Pertama']);
    expect(halaman2.body.meta).toEqual({ page: 2, limit: 2, total: 3 });
  });

  test.each(['page=0', 'limit=101', 'sort=acak', 'category=MASAK', 'q=a&q=b'])('?%s dibalas 400', async (query) => {
    expect((await cari(query)).status).toBe(400);
  });

  test('bookmark_id hanya terisi untuk pengguna yang menyimpannya', async () => {
    const konten = await buat(admin);
    const simpan = await kirim('post', '/bookmarks', { token: user.token, isi: { [rujukan]: konten[id] } });
    const lihat = (token) => kirim('get', `${alamat}/${konten[id]}`, { token });
    expect((await lihat(user.token)).body.data.bookmark_id).toBe(simpan.body.data.id_bookmark);
    expect((await lihat(admin.token)).body.data.bookmark_id).toBeNull();
  });
});

describe('khusus berita', () => {
  test('for_you=true hanya menampilkan kategori minat pengguna', async () => {
    await buatBerita(admin, { title: 'Berita Reksadana', category: 'REKSADANA' });
    await buatBerita(admin, { title: 'Berita Perbankan', category: 'PERBANKAN' });
    const res = await kirim('get', '/news?for_you=true', { token: user.token });
    expect(res.body.data.map((b) => b.title)).toEqual(['Berita Reksadana']);
  });
});

describe('khusus jurnal', () => {
  test('daftar bisa disaring berdasarkan edisi', async () => {
    await buatJurnal(admin, { title: 'Jurnal Pagi', edition: 'PAGI' });
    await buatJurnal(admin, { title: 'Jurnal Sore', edition: 'SORE' });
    const res = await kirim('get', '/journals?edition=SORE', { token: user.token });
    expect(res.body.data.map((j) => j.title)).toEqual(['Jurnal Sore']);
  });

  test('edisi yang tidak dikenal dibalas 400', async () => {
    const res = await kirim('post', '/journals', { token: admin.token, isi: { ...FORM_JURNAL, edition: 'MALAM' } });
    expect(kolomSalah(res)).toEqual(['edition']);
  });
});
