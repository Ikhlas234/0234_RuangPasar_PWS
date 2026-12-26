// Service diuji tanpa database: repository diganti tiruan.
jest.mock('../../../src/repositories/userRepository');
const userRepository = require('../../../src/repositories/userRepository');
const { DataGanda, MelanggarRelasi } = require('../../../src/repositories/kesalahanData');
const userService = require('../../../src/services/userService');

const ID_ADMIN = 1;
const FORM = {
  nama_lengkap: 'Rina', email: 'rina@example.com', password: 'Belajar2026', role: 'USER', interests: ['EDUKASI'],
};

describe('membuat pengguna', () => {
  test('email ganda menjadi 409', async () => {
    userRepository.buat.mockRejectedValue(new DataGanda());
    await expect(userService.buat(FORM)).rejects.toMatchObject({ status: 409, message: 'Email sudah terdaftar' });
  });

  test('error lain tidak disamarkan sebagai email ganda', async () => {
    userRepository.buat.mockRejectedValue(new Error('koneksi terputus'));
    await expect(userService.buat(FORM)).rejects.toThrow('koneksi terputus');
  });
});

describe('mengubah pengguna', () => {
  test('ADMIN tidak bisa menurunkan role sendiri, dan datanya tidak diubah', async () => {
    userRepository.cariById.mockResolvedValue({ id_user: ID_ADMIN });
    await expect(userService.ubah('1', FORM, ID_ADMIN)).rejects.toMatchObject({ status: 409 });
    expect(userRepository.ubah).not.toHaveBeenCalled();
  });

  test('pengguna yang tidak ada menjadi 404', async () => {
    userRepository.cariById.mockResolvedValue(null);
    await expect(userService.ubah('9', FORM, ID_ADMIN)).rejects.toMatchObject({ status: 404 });
  });
});

describe('menghapus pengguna', () => {
  test('akun sendiri ditolak sebelum database disentuh', async () => {
    await expect(userService.hapus('1', ID_ADMIN)).rejects.toMatchObject({ status: 409 });
    expect(userRepository.hapus).not.toHaveBeenCalled();
  });

  test('penulis yang kontennya masih ada menjadi 409', async () => {
    userRepository.hapus.mockRejectedValue(new MelanggarRelasi());
    await expect(userService.hapus('2', ID_ADMIN)).rejects.toMatchObject({ status: 409 });
  });

  test('error lain diteruskan apa adanya', async () => {
    userRepository.hapus.mockRejectedValue(new Error('koneksi terputus'));
    await expect(userService.hapus('2', ID_ADMIN)).rejects.toThrow('koneksi terputus');
  });
});
