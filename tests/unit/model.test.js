// Aturan yang diperiksa model sebelum data dikirim ke database.
const { User, Bookmark } = require('../../src/models');

describe('Bookmark harus merujuk tepat satu konten', () => {
  test.each([
    ['berita saja', { news_id: 1 }, true],
    ['jurnal saja', { journal_id: 1 }, true],
    ['tanpa konten', {}, false],
    ['dua konten', { news_id: 1, journal_id: 1 }, false],
  ])('%s', async (_, konten, boleh) => {
    const periksa = Bookmark.build({ user_id: 1, ...konten }).validate();
    if (boleh) await expect(periksa).resolves.toBeDefined();
    else await expect(periksa).rejects.toThrow('tepat satu');
  });
});

describe('User', () => {
  const data = { nama_lengkap: 'Dimas', email: 'dimas@example.com' };

  test('akun EMAIL wajib memiliki kata sandi, akun Google tidak', async () => {
    await expect(User.build(data).validate()).rejects.toThrow('wajib memiliki kata sandi');
    await expect(User.build({ ...data, auth_provider: 'GOOGLE' }).validate()).resolves.toBeDefined();
  });

  test('minat disimpan sebagai teks dan dibaca sebagai array', () => {
    const user = User.build({ ...data, interests: ['EDUKASI', 'REGULASI'] });
    expect(user.getDataValue('interests')).toBe('EDUKASI,REGULASI');
    expect(user.interests).toEqual(['EDUKASI', 'REGULASI']);
  });
});
