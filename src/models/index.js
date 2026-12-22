// Mengumpulkan semua model dan mendefinisikan relasinya di satu tempat.
const sequelize = require('../config/database');
const User = require('./User');
const NewsArticle = require('./NewsArticle');
const AnalysisJournal = require('./AnalysisJournal');
const Bookmark = require('./Bookmark');
const AiDiscussion = require('./AiDiscussion');

// One-to-many: satu ADMIN menulis banyak berita dan jurnal.
// RESTRICT: penulis tidak bisa dihapus selama kontennya masih ada.
const penulis = { foreignKey: 'created_by', onDelete: 'RESTRICT' };
User.hasMany(NewsArticle, { ...penulis, as: 'berita' });
NewsArticle.belongsTo(User, { ...penulis, as: 'penulis' });
User.hasMany(AnalysisJournal, { ...penulis, as: 'jurnal' });
AnalysisJournal.belongsTo(User, { ...penulis, as: 'penulis' });

// One-to-many: bookmark dan riwayat AI ikut terhapus bersama akun pemiliknya.
const pemilik = { foreignKey: 'user_id', onDelete: 'CASCADE' };
User.hasMany(Bookmark, { ...pemilik, as: 'bookmarks' });
Bookmark.belongsTo(User, { ...pemilik, as: 'pemilik' });
User.hasMany(AiDiscussion, { ...pemilik, as: 'diskusi' });
AiDiscussion.belongsTo(User, { ...pemilik, as: 'pemilik' });

// Bookmark terhapus bila kontennya dihapus.
NewsArticle.hasMany(Bookmark, { foreignKey: 'news_id', as: 'bookmarks', onDelete: 'CASCADE' });
Bookmark.belongsTo(NewsArticle, { foreignKey: 'news_id', as: 'news', onDelete: 'CASCADE' });
AnalysisJournal.hasMany(Bookmark, { foreignKey: 'journal_id', as: 'bookmarks', onDelete: 'CASCADE' });
Bookmark.belongsTo(AnalysisJournal, { foreignKey: 'journal_id', as: 'journal', onDelete: 'CASCADE' });

// Riwayat AI tetap ada bila kontennya dihapus, hanya rujukannya dikosongkan.
NewsArticle.hasMany(AiDiscussion, { foreignKey: 'news_id', as: 'diskusi', onDelete: 'SET NULL' });
AiDiscussion.belongsTo(NewsArticle, { foreignKey: 'news_id', as: 'news', onDelete: 'SET NULL' });
AnalysisJournal.hasMany(AiDiscussion, { foreignKey: 'journal_id', as: 'diskusi', onDelete: 'SET NULL' });
AiDiscussion.belongsTo(AnalysisJournal, { foreignKey: 'journal_id', as: 'journal', onDelete: 'SET NULL' });

// Many-to-many: pengguna menyimpan banyak konten, konten disimpan banyak pengguna.
// unique: false karena aturan uniknya (per pengguna) sudah ditulis di model Bookmark. Tanpa ini
// Sequelize membuat UNIQUE (news_id), sehingga satu berita hanya bisa disimpan satu pengguna.
const lewatBookmark = { model: Bookmark, unique: false };
User.belongsToMany(NewsArticle, {
  through: lewatBookmark, foreignKey: 'user_id', otherKey: 'news_id', as: 'beritaTersimpan',
});
NewsArticle.belongsToMany(User, {
  through: lewatBookmark, foreignKey: 'news_id', otherKey: 'user_id', as: 'penyimpan',
});
User.belongsToMany(AnalysisJournal, {
  through: lewatBookmark, foreignKey: 'user_id', otherKey: 'journal_id', as: 'jurnalTersimpan',
});
AnalysisJournal.belongsToMany(User, {
  through: lewatBookmark, foreignKey: 'journal_id', otherKey: 'user_id', as: 'penyimpan',
});

module.exports = { sequelize, User, NewsArticle, AnalysisJournal, Bookmark, AiDiscussion };
