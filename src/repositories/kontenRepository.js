// Berita dan jurnal punya operasi data yang sama, jadi keduanya dibuat oleh satu fungsi ini.
const { User, Bookmark } = require('../models');
const { syaratCari, urutan } = require('../utils/konten');

// Mengambil nama penulis dan bookmark milik pengguna yang sedang login saja.
function sertakan(id_user) {
  return [
    { model: User, as: 'penulis', attributes: ['nama_lengkap'] },
    { model: Bookmark, as: 'bookmarks', attributes: ['id_bookmark'], where: { user_id: id_user }, required: false },
  ];
}

function buatKontenRepository(Model, kolomId) {
  return {
    cariById(id) {
      return Model.findByPk(id);
    },

    cariDetail(id, id_user) {
      return Model.findByPk(id, { include: sertakan(id_user) });
    },

    // saringan berisi nilai kolom yang harus cocok, misalnya { category: 'EDUKASI' }.
    // Nilai berupa array berarti salah satunya.
    cariDanHitung({ q, saringan, sort, page, limit, id_user }) {
      return Model.findAndCountAll({
        where: { ...(q ? syaratCari(q) : {}), ...saringan },
        attributes: { exclude: ['content'] },
        include: sertakan(id_user),
        distinct: true, // hasil gabungan dengan tabel bookmark tidak dihitung dua kali
        order: urutan(sort, kolomId),
        limit,
        offset: (page - 1) * limit,
      });
    },

    async buat(data) {
      const konten = await Model.create(data);
      return konten[kolomId];
    },

    ubah(konten, data) {
      return konten.update(data);
    },

    async hapus(id) {
      return (await Model.destroy({ where: { [kolomId]: id } })) > 0;
    },
  };
}

module.exports = { buatKontenRepository };
