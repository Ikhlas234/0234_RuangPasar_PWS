// Aturan yang sama untuk berita dan jurnal. Perbedaannya diisi oleh newsService dan journalService.
const { KesalahanApi } = require('../utils/kesalahan');
const { hitungMenitBaca, bacaHalaman } = require('../utils/konten');

// Mengubah hasil query menjadi data yang dikirim ke client.
function formatKonten(konten) {
  const { penulis, bookmarks, created_by, ...kolom } = konten.toJSON();
  return { ...kolom, penulis: penulis.nama_lengkap, bookmark_id: bookmarks[0]?.id_bookmark ?? null };
}

// kolomForm: kolom yang boleh diisi client. Kolom lain yang ikut dikirim diabaikan.
// susunSaringan: mengubah parameter alamat menjadi syarat kolom.
function buatKontenService({ repository, kolomForm, susunSaringan, pesanTidakAda }) {
  function isiForm(form) {
    const isi = Object.fromEntries(kolomForm.map((kolom) => [kolom, form[kolom]]));
    return { ...isi, read_minutes: hitungMenitBaca(form.content) };
  }

  async function ambil(id, user) {
    const konten = await repository.cariDetail(id, user.id_user);
    if (!konten) throw new KesalahanApi(404, pesanTidakAda);
    return konten;
  }

  return {
    async daftar(query, user) {
      const { page, limit } = bacaHalaman(query);
      const { count, rows } = await repository.cariDanHitung({
        q: query.q, sort: query.sort, saringan: susunSaringan(query, user), page, limit, id_user: user.id_user,
      });
      return { data: rows.map(formatKonten), meta: { page, limit, total: count } };
    },

    async detail(id, user) {
      return formatKonten(await ambil(id, user));
    },

    // Penulis diambil dari akun yang login, bukan dari data yang dikirim.
    async buat(form, user) {
      const id = await repository.buat({ ...isiForm(form), created_by: user.id_user });
      return formatKonten(await ambil(id, user));
    },

    async ubah(id, form, user) {
      const konten = await ambil(id, user);
      await repository.ubah(konten, isiForm(form));
      return formatKonten(konten);
    },

    // Bookmark konten ini ikut terhapus oleh database.
    async hapus(id) {
      if (!(await repository.hapus(id))) throw new KesalahanApi(404, pesanTidakAda);
    },
  };
}

module.exports = { buatKontenService };
