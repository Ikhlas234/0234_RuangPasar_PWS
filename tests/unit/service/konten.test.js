// Service diuji tanpa database: repository diganti tiruan.
jest.mock('../../../src/repositories/newsRepository');
jest.mock('../../../src/repositories/journalRepository');
jest.mock('../../../src/repositories/bookmarkRepository');
const newsRepository = require('../../../src/repositories/newsRepository');
const journalRepository = require('../../../src/repositories/journalRepository');
const bookmarkRepository = require('../../../src/repositories/bookmarkRepository');
const { DataGanda, MelanggarRelasi } = require('../../../src/repositories/kesalahanData');
const newsService = require('../../../src/services/newsService');
const journalService = require('../../../src/services/journalService');
const bookmarkService = require('../../../src/services/bookmarkService');

const USER = { id_user: 7, interests: ['REKSADANA', 'EDUKASI'] };
const barisData = (isi) => ({ toJSON: () => isi });

describe('saringan daftar', () => {
  beforeEach(() => {
    newsRepository.cariDanHitung.mockResolvedValue({ count: 0, rows: [] });
    journalRepository.cariDanHitung.mockResolvedValue({ count: 0, rows: [] });
  });

  test.each([
    ['tanpa saringan', {}, {}],
    ['for_you memakai minat pengguna', { for_you: 'true' }, { category: USER.interests }],
    ['for_you=false', { for_you: 'false' }, {}],
    ['category mengalahkan for_you', { category: 'REGULASI', for_you: 'true' }, { category: 'REGULASI' }],
  ])('berita: %s', async (_, query, saringan) => {
    await newsService.daftar(query, USER);
    expect(newsRepository.cariDanHitung).toHaveBeenCalledWith(expect.objectContaining({ saringan, id_user: 7 }));
  });

  test('jurnal: kategori dan edisi bisa dipakai bersamaan', async () => {
    await journalService.daftar({ category: 'SAHAM_IDX', edition: 'PAGI', page: '2', limit: '5' }, USER);
    expect(journalRepository.cariDanHitung).toHaveBeenCalledWith(
      expect.objectContaining({ saringan: { category: 'SAHAM_IDX', edition: 'PAGI' }, page: 2, limit: 5 })
    );
  });
});

describe('membuat berita', () => {
  test('kolom di luar form diabaikan, penulis dan lama baca diisi server', async () => {
    newsRepository.buat.mockResolvedValue(3);
    newsRepository.cariDetail.mockResolvedValue(
      barisData({ id_news: 3, created_by: 7, penulis: { nama_lengkap: 'Nadia' }, bookmarks: [] })
    );
    const hasil = await newsService.buat({ title: 'Judul', content: 'satu dua', id_news: 99, created_by: 1 }, USER);
    const [disimpan] = newsRepository.buat.mock.lastCall;
    expect(disimpan).toMatchObject({ title: 'Judul', created_by: 7, read_minutes: 1 });
    expect(disimpan).not.toHaveProperty('id_news');
    expect(hasil).toEqual({ id_news: 3, penulis: 'Nadia', bookmark_id: null });
  });
});

describe('menyimpan bookmark', () => {
  test.each([
    ['konten yang sudah disimpan', new DataGanda(), { status: 409 }],
    ['konten yang tidak ada', new MelanggarRelasi(), { status: 404 }],
    ['error lain', new Error('koneksi terputus'), { message: 'koneksi terputus' }],
  ])('%s', async (_, error, hasil) => {
    bookmarkRepository.buat.mockRejectedValue(error);
    await expect(bookmarkService.simpan(7, { news_id: 1 })).rejects.toMatchObject(hasil);
  });
});
