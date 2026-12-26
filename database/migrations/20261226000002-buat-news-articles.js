// Tabel news_articles: berita pasar yang ditulis ADMIN.
const { pasangIndex, aktifkanRls, hapusTabelKosong } = require('../bantuan');

module.exports = {
  async up(queryInterface, { DataTypes }) {
    await queryInterface.createTable('news_articles', {
      id_news: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      title: { type: DataTypes.STRING(200), allowNull: false },
      category: { type: DataTypes.STRING(30), allowNull: false },
      tag_label: { type: DataTypes.STRING(50) },
      summary: { type: DataTypes.STRING(300), allowNull: false },
      content: { type: DataTypes.TEXT, allowNull: false },
      image_url: { type: DataTypes.STRING(500) },
      source_url: { type: DataTypes.STRING(500) },
      read_minutes: { type: DataTypes.SMALLINT, allowNull: false },
      is_featured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      // RESTRICT: penulis tidak bisa dihapus selama beritanya masih ada.
      created_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id_user' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });
    await pasangIndex(queryInterface, 'news_articles', ['category', 'created_at']);
    await aktifkanRls(queryInterface, 'news_articles');
  },

  down: (queryInterface) => hapusTabelKosong(queryInterface, 'news_articles'),
};
