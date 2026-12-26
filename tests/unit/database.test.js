// Pengaturan koneksi dibaca ulang di setiap test dengan environment variable yang berbeda.
const ENV_ASLI = { ...process.env };
const ALAMAT = 'postgresql://postgres:rahasia123@db.example.com:6543/postgres';

function muatKoneksi(env) {
  process.env = { ...ENV_ASLI, DB_SSL_CA: '', ...env };
  let sequelize;
  jest.isolateModules(() => { sequelize = require('../../src/config/database'); });
  return sequelize;
}

afterEach(() => { process.env = ENV_ASLI; });

describe('DATABASE_URL', () => {
  test.each([
    ['alamat biasa', ALAMAT],
    ['nama variabel ikut tertempel', `DATABASE_URL=${ALAMAT}`],
    ['diapit tanda kutip dan spasi', ` "${ALAMAT}" `],
  ])('%s tetap terbaca', (_, DATABASE_URL) => {
    expect(muatKoneksi({ DATABASE_URL }).config).toMatchObject({ host: 'db.example.com', port: '6543' });
  });

  test('kosong ditolak', () => {
    expect(() => muatKoneksi({ DATABASE_URL: ' ' })).toThrow('DATABASE_URL belum diisi');
  });

  test('bentuk yang salah ditolak tanpa menampilkan kata sandinya', () => {
    const muat = () => muatKoneksi({ DATABASE_URL: 'postgresql://postgres:rahasia123' });
    expect(muat).toThrow('Bentuk DATABASE_URL salah');
    expect(muat).not.toThrow('rahasia123');
  });
});

describe('SSL', () => {
  const ssl = (env) => muatKoneksi({ DATABASE_URL: ALAMAT, ...env }).options.dialectOptions.ssl;

  test('mati hanya bila DB_SSL bernilai false', () => {
    expect(ssl({ DB_SSL: 'false' })).toBe(false);
    expect(ssl({ DB_SSL: 'true' })).toEqual({ require: true, rejectUnauthorized: false });
  });

  test('sertifikat server diperiksa bila DB_SSL_CA diisi', () => {
    expect(ssl({ DB_SSL: 'true', DB_SSL_CA: 'baris1\\nbaris2' })).toEqual({
      require: true, rejectUnauthorized: true, ca: 'baris1\nbaris2',
    });
  });
});
