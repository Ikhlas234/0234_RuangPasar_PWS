// Tabel analysis_journals: jurnal analisis edisi Pagi/Siang/Sore yang ditulis ADMIN.
const { pasangCheck, pasangIndex, aktifkanRls, hapusTabelKosong } = require('../bantuan');

module.exports = {
  async up(queryInterface, { DataTypes }) {
    await queryInterface.createTable('analysis_journals', {
      id_journal: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      title: { type: DataTypes.STRING(200), allowNull: false },
      category: { type: DataTypes.STRING(30), allowNull: false },
      edition: { type: DataTypes.STRING(5), allowNull: false },
      summary: { type: DataTypes.STRING(300), allowNull: false },
      content: { type: DataTypes.TEXT, allowNull: false },
      cover_image_url: { type: DataTypes.STRING(500) },
      read_minutes: { type: DataTypes.SMALLINT, allowNull: false },
      is_featured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      // RESTRICT: penulis tidak bisa dihapus selama jurnalnya masih ada.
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
    await pasangCheck(
      queryInterface, 'analysis_journals', 'analysis_journals_edition_check', "edition IN ('PAGI', 'SIANG', 'SORE')"
    );
    await pasangIndex(queryInterface, 'analysis_journals', ['category', 'created_at']);
    await aktifkanRls(queryInterface, 'analysis_journals');
  },

  down: (queryInterface) => hapusTabelKosong(queryInterface, 'analysis_journals'),
};
