// Aturan akun pengguna, dipakai pendaftaran dan kelola pengguna oleh ADMIN.
const userRepository = require('../repositories/userRepository');
const { DataGanda, MelanggarRelasi } = require('../repositories/kesalahanData');
const { KesalahanApi } = require('../utils/kesalahan');
const { buatHash } = require('../utils/sandi');
const { bacaHalaman } = require('../utils/konten');

// Data akun yang dilihat ADMIN, tanpa hash kata sandi dan token.
function formatPengguna({ id_user, nama_lengkap, email, role, interests, auth_provider, created_at, updated_at }) {
  return { id_user, nama_lengkap, email, role, interests, auth_provider, created_at, updated_at };
}

// Email ganda ditolak oleh aturan UNIQUE di database, jadi dua permintaan bersamaan pun tetap aman.
async function tolakEmailGanda(proses) {
  try {
    return await proses;
  } catch (err) {
    if (err instanceof DataGanda) throw new KesalahanApi(409, 'Email sudah terdaftar');
    throw err;
  }
}

async function ambil(id) {
  const user = await userRepository.cariById(id);
  if (!user) throw new KesalahanApi(404, 'Pengguna tidak ditemukan');
  return user;
}

async function daftar({ q, role, ...query }) {
  const { page, limit } = bacaHalaman(query);
  const { count, rows } = await userRepository.cariDanHitung({ q, role, page, limit });
  return { data: rows.map(formatPengguna), meta: { page, limit, total: count } };
}

async function detail(id) {
  return formatPengguna(await ambil(id));
}

async function buat({ nama_lengkap, email, password, role, interests }) {
  const password_hash = await buatHash(password);
  const user = await tolakEmailGanda(
    userRepository.buat({ nama_lengkap, email, password_hash, role, interests: [...new Set(interests)] })
  );
  return formatPengguna(user);
}

// id_pelaku adalah ADMIN yang sedang login. Kata sandi tidak bisa diubah dari sini.
async function ubah(id, { nama_lengkap, email, role, interests }, id_pelaku) {
  const user = await ambil(id);
  // Mencegah ADMIN mengunci dirinya sendiri dari fitur ini.
  if (user.id_user === id_pelaku && role !== 'ADMIN') {
    throw new KesalahanApi(409, 'Anda tidak bisa menurunkan role akun sendiri');
  }
  await tolakEmailGanda(
    userRepository.ubah(user, { nama_lengkap, email, role, interests: [...new Set(interests)] })
  );
  return formatPengguna(user);
}

// Bookmark dan riwayat AI miliknya ikut terhapus oleh database.
async function hapus(id, id_pelaku) {
  if (Number(id) === id_pelaku) throw new KesalahanApi(409, 'Anda tidak bisa menghapus akun sendiri');
  let terhapus;
  try {
    terhapus = await userRepository.hapus(id);
  } catch (err) {
    if (err instanceof MelanggarRelasi) throw new KesalahanApi(409, 'Pengguna masih memiliki berita atau jurnal');
    throw err;
  }
  if (!terhapus) throw new KesalahanApi(404, 'Pengguna tidak ditemukan');
}

module.exports = { daftar, detail, buat, ubah, hapus };
