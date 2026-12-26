// Claude API diganti tiruan, jadi test tidak memakai internet dan tidak memakai saldo.
const mockCreate = jest.fn();
jest.mock('@anthropic-ai/sdk', () => {
  class Anthropic { messages = { create: mockCreate }; }
  Anthropic.AnthropicError = class extends Error {};
  return Anthropic;
});
const { AnthropicError } = require('@anthropic-ai/sdk');
const { sequelize, kirim, kosongkanDatabase, buatPengguna, buatBerita, buatJurnal } = require('../bantuan');
const { batasAlya } = require('../../src/middleware/batasPermintaan');

const JAWABAN = 'Indeks saham adalah ukuran pasar.';
let admin;
let user;

beforeEach(async () => {
  await kosongkanDatabase();
  admin = await buatPengguna({ role: 'ADMIN' });
  user = await buatPengguna();
  batasAlya.resetKey(`pengguna-${user.id}`);
  mockCreate.mockReset().mockResolvedValue({ stop_reason: 'end_turn', content: [{ type: 'text', text: JAWABAN }] });
});
afterAll(() => sequelize.close());

const tanya = (isi, token = user.token) =>
  kirim('post', '/ai/discussions', { token, isi: { mode: 'TANYA', user_prompt: 'Apa itu indeks saham?', ...isi } });
const daftar = (query = '') => kirim('get', `/ai/discussions?${query}`, { token: user.token });

describe('bertanya ke Alya AI', () => {
  test('jawaban dikirim bersama disclaimer dan tersimpan di riwayat', async () => {
    const res = await tanya();
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      title: 'Apa itu indeks saham?', ai_answer: JAWABAN, konten: null,
      disclaimer: expect.stringContaining('bukan saran investasi'),
    });
    expect((await daftar()).body.meta.total).toBe(1);
  });

  test('mode RINGKAS memakai isi jurnal yang dirujuk', async () => {
    const { id_journal } = await buatJurnal(admin, { title: 'Jurnal Pagi', content: 'Isi khusus jurnal' });
    const res = await tanya({ mode: 'RINGKAS', journal_id: id_journal });
    expect(res.body.data).toMatchObject({ title: 'Ringkasan: Jurnal Pagi', konten: { id_journal } });
    expect(mockCreate.mock.lastCall[0].messages[0].content).toContain('Isi khusus jurnal');
  });

  test.each([
    ['RINGKAS tanpa konten', { mode: 'RINGKAS' }],
    ['mode tidak dikenal', { mode: 'TEBAK' }],
    ['pertanyaan terlalu pendek', { user_prompt: 'Hai' }],
    ['dua konten sekaligus', { news_id: 1, journal_id: 1 }],
  ])('%s dibalas 400 tanpa memanggil Claude', async (_, isi) => {
    expect((await tanya(isi)).status).toBe(400);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  test('konten yang tidak ada dibalas 404 tanpa memanggil Claude', async () => {
    expect((await tanya({ news_id: 999 })).status).toBe(404);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  test('gangguan Claude dibalas 503 dan tidak disimpan ke riwayat', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockCreate.mockRejectedValue(new AnthropicError('kunci API salah'));
    const res = await tanya();
    expect(res.status).toBe(503);
    expect(res.text).not.toContain('kunci');
    expect((await daftar()).body.meta.total).toBe(0);
  });

  test('pertanyaan ke-21 dalam satu jam dibalas 429, pengguna lain tidak terpengaruh', async () => {
    for (let i = 0; i < 20; i += 1) expect((await tanya()).status).toBe(201);
    expect((await tanya()).status).toBe(429);
    expect((await tanya({}, admin.token)).status).toBe(201);
  });
});

describe('riwayat Alya AI', () => {
  let berita;
  let alamat;
  beforeEach(async () => {
    berita = await buatBerita(admin);
    const res = await tanya({ news_id: berita.id_news });
    alamat = `/ai/discussions/${res.body.data.id_discussion}`;
  });
  const lihat = () => kirim('get', alamat, { token: user.token });

  test('daftar bisa dicari dan disaring', async () => {
    await tanya({ mode: 'RINGKAS', news_id: berita.id_news, user_prompt: 'Tolong ringkas berita ini' });
    expect((await daftar('q=tolong')).body.meta.total).toBe(1);
    expect((await daftar('mode=TANYA')).body.meta.total).toBe(1);
    expect((await daftar('q=tidakada')).body.meta.total).toBe(0);
  });

  test('judul dan catatan bisa diubah, jawaban Alya tidak', async () => {
    const isi = { title: 'Belajar indeks', personal_note: 'Untuk ujian', ai_answer: 'Diubah' };
    expect((await kirim('put', alamat, { token: user.token, isi })).status).toBe(200);
    expect((await lihat()).body.data).toMatchObject({
      title: 'Belajar indeks', personal_note: 'Untuk ujian', ai_answer: JAWABAN,
    });
  });

  test('milik orang lain dianggap tidak ada, bahkan untuk ADMIN', async () => {
    const { token } = admin;
    const isi = { title: 'Diambil alih', personal_note: null };
    expect((await kirim('get', alamat, { token })).status).toBe(404);
    expect((await kirim('put', alamat, { token, isi })).status).toBe(404);
    expect((await kirim('delete', alamat, { token })).status).toBe(404);
    expect((await lihat()).status).toBe(200);
  });

  test('tetap ada saat beritanya dihapus, hanya rujukannya yang kosong', async () => {
    await kirim('delete', `/news/${berita.id_news}`, { token: admin.token });
    expect((await lihat()).body.data).toMatchObject({ news_id: null, konten: null, ai_answer: JAWABAN });
  });

  test('bisa dihapus', async () => {
    expect((await kirim('delete', alamat, { token: user.token })).status).toBe(200);
    expect((await lihat()).status).toBe(404);
  });
});
