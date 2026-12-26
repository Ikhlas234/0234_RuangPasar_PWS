const { sukses, gagal, tangani } = require('../../src/utils/respon');
const { tidakDitemukan, penanganError } = require('../../src/middleware/penangananError');

// Pengganti objek res milik Express yang mencatat status dan isi balasannya.
function buatRes() {
  const res = { headersSent: false };
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

describe('bentuk respons', () => {
  test('sukses dengan meta', () => {
    const res = buatRes();
    sukses(res, 200, 'Berhasil', [1], { page: 1 });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ success: true, message: 'Berhasil', data: [1], meta: { page: 1 } });
  });

  test('gagal tanpa errors tidak memuat kolom errors', () => {
    const res = buatRes();
    gagal(res, 404, 'Tidak ada');
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Tidak ada', data: null });
  });
});

describe('tangani', () => {
  test('error dari fungsi async diteruskan ke penangan error', async () => {
    const error = new Error('gagal');
    const next = jest.fn();
    await tangani(async () => { throw error; })({}, {}, next);
    expect(next).toHaveBeenCalledWith(error);
  });
});

describe('penangan error', () => {
  test('alamat yang tidak dikenal dibalas 404', () => {
    const res = buatRes();
    tidakDitemukan({}, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test.each([
    ['entity.parse.failed', 400],
    ['entity.too.large', 413],
  ])('%s dibalas %i', (type, status) => {
    const res = buatRes();
    penanganError({ type }, {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(status);
  });

  test('detail error hanya dicatat di server, tidak dikirim ke client', () => {
    const catat = jest.spyOn(console, 'error').mockImplementation(() => {});
    const res = buatRes();
    const error = new Error('password database salah');
    penanganError(error, {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(500);
    expect(JSON.stringify(res.json.mock.calls)).not.toContain('password');
    expect(catat).toHaveBeenCalledWith(error);
  });

  test('bila respons sudah terkirim, error diserahkan ke Express', () => {
    const next = jest.fn();
    const error = new Error('terputus');
    penanganError(error, {}, { headersSent: true }, next);
    expect(next).toHaveBeenCalledWith(error);
  });
});
