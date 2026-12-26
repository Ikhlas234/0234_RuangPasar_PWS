const { Op } = require('sequelize');
const { hitungMenitBaca, syaratCari, urutan, bacaHalaman } = require('../../src/utils/konten');

describe('hitungMenitBaca', () => {
  test.each([
    [1, 1],
    [200, 1],
    [201, 2],
    [1000, 5],
  ])('%i kata dibaca dalam %i menit', (jumlahKata, menit) => {
    expect(hitungMenitBaca(Array(jumlahKata).fill('kata').join(' '))).toBe(menit);
  });
});

describe('syaratCari', () => {
  test('mencari di setiap kolom yang diminta', () => {
    const syarat = syaratCari('saham', ['title', 'content']);
    expect(syarat[Op.or]).toEqual([
      { title: { [Op.iLike]: '%saham%' } },
      { content: { [Op.iLike]: '%saham%' } },
    ]);
  });

  test('tanda % dan _ dicari sebagai huruf biasa', () => {
    const [{ title }] = syaratCari('5%_a', ['title'])[Op.or];
    expect(title[Op.iLike]).toBe('%5\\%\\_a%');
  });
});

describe('urutan', () => {
  test.each([
    ['terbaru', [['created_at', 'DESC'], ['id_news', 'DESC']]],
    ['terlama', [['created_at', 'ASC'], ['id_news', 'ASC']]],
    ['tersingkat', [['read_minutes', 'ASC'], ['id_news', 'DESC']]],
    [undefined, [['created_at', 'DESC'], ['id_news', 'DESC']]],
  ])('sort %s', (sort, hasil) => {
    expect(urutan(sort, 'id_news')).toEqual(hasil);
  });
});

describe('bacaHalaman', () => {
  test('memakai halaman 1 berisi 20 item bila tidak diisi', () => {
    expect(bacaHalaman({})).toEqual({ page: 1, limit: 20 });
  });

  test('mengubah teks dari alamat menjadi angka', () => {
    expect(bacaHalaman({ page: '3', limit: '5' })).toEqual({ page: 3, limit: 5 });
  });
});
