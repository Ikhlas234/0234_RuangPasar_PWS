// Tabel ai_discussions: riwayat tanya jawab dan ringkasan Alya AI.
const { pasangCheck, pasangIndex, aktifkanRls, hapusTabelKosong } = require('../bantuan');

module.exports = {
  async up(queryInterface, { DataTypes }) {
    const rujukan = (model, key, onDelete) => ({
      type: DataTypes.INTEGER, references: { model, key }, onUpdate: 'CASCADE', onDelete,
    });
    await queryInterface.createTable('ai_discussions', {
      id_discussion: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      user_id: { ...rujukan('users', 'id_user', 'CASCADE'), allowNull: false },
      // SET NULL: riwayat tetap ada bila kontennya dihapus, hanya rujukannya dikosongkan.
      news_id: rujukan('news_articles', 'id_news', 'SET NULL'),
      journal_id: rujukan('analysis_journals', 'id_journal', 'SET NULL'),
      mode: { type: DataTypes.STRING(7), allowNull: false },
      title: { type: DataTypes.STRING(120), allowNull: false },
      user_prompt: { type: DataTypes.TEXT, allowNull: false },
      ai_answer: { type: DataTypes.TEXT, allowNull: false },
      disclaimer: { type: DataTypes.STRING(300), allowNull: false },
      personal_note: { type: DataTypes.TEXT },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });
    await pasangCheck(queryInterface, 'ai_discussions', 'ai_discussions_mode_check', "mode IN ('TANYA', 'RINGKAS')");
    await pasangIndex(queryInterface, 'ai_discussions', ['user_id', 'created_at']);
    await aktifkanRls(queryInterface, 'ai_discussions');
  },

  down: (queryInterface) => hapusTabelKosong(queryInterface, 'ai_discussions'),
};
