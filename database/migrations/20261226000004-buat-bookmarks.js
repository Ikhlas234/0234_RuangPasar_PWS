// Tabel bookmarks: penghubung many-to-many antara pengguna dan konten.
const { pasangCheck, pasangIndex, aktifkanRls, hapusTabelKosong } = require('../bantuan');

module.exports = {
  async up(queryInterface, { DataTypes }) {
    // CASCADE: bookmark ikut terhapus bersama pemilik atau kontennya.
    const rujukan = (model, key) => ({
      type: DataTypes.INTEGER, references: { model, key }, onUpdate: 'CASCADE', onDelete: 'CASCADE',
    });
    await queryInterface.createTable('bookmarks', {
      id_bookmark: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      user_id: { ...rujukan('users', 'id_user'), allowNull: false },
      news_id: rujukan('news_articles', 'id_news'),
      journal_id: rujukan('analysis_journals', 'id_journal'),
      personal_note: { type: DataTypes.TEXT },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });
    await pasangCheck(
      queryInterface, 'bookmarks', 'bookmarks_satu_konten_check', 'num_nonnulls(news_id, journal_id) = 1'
    );
    // Konten yang sama tidak bisa disimpan dua kali oleh pengguna yang sama.
    await pasangIndex(queryInterface, 'bookmarks', ['user_id', 'news_id'], { unik: true });
    await pasangIndex(queryInterface, 'bookmarks', ['user_id', 'journal_id'], { unik: true });
    await aktifkanRls(queryInterface, 'bookmarks');
  },

  down: (queryInterface) => hapusTabelKosong(queryInterface, 'bookmarks'),
};
