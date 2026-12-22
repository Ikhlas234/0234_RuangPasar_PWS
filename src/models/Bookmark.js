// Koleksi tersimpan: penghubung many-to-many antara pengguna dan konten.
// Setiap baris merujuk tepat satu konten: berita ATAU jurnal.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Bookmark = sequelize.define(
  'Bookmark',
  {
    id_bookmark: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    news_id: { type: DataTypes.INTEGER },
    journal_id: { type: DataTypes.INTEGER },
    personal_note: { type: DataTypes.TEXT },
  },
  {
    tableName: 'bookmarks',
    // Konten yang sama tidak bisa disimpan dua kali oleh pengguna yang sama.
    indexes: [
      { unique: true, fields: ['user_id', 'news_id'] },
      { unique: true, fields: ['user_id', 'journal_id'] },
    ],
    validate: {
      tepatSatuKonten() {
        if (Boolean(this.news_id) === Boolean(this.journal_id)) {
          throw new Error('Bookmark harus merujuk tepat satu berita atau jurnal');
        }
      },
    },
  }
);

module.exports = Bookmark;
