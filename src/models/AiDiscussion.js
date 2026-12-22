// Riwayat tanya jawab dan ringkasan Alya AI.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const AiDiscussion = sequelize.define(
  'AiDiscussion',
  {
    id_discussion: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    news_id: { type: DataTypes.INTEGER },
    journal_id: { type: DataTypes.INTEGER },
    mode: { type: DataTypes.STRING(7), allowNull: false, validate: { isIn: [['TANYA', 'RINGKAS']] } },
    title: { type: DataTypes.STRING(120), allowNull: false },
    user_prompt: { type: DataTypes.TEXT, allowNull: false },
    ai_answer: { type: DataTypes.TEXT, allowNull: false },
    disclaimer: { type: DataTypes.STRING(300), allowNull: false },
    personal_note: { type: DataTypes.TEXT },
  },
  { tableName: 'ai_discussions', indexes: [{ fields: ['user_id', 'created_at'] }] }
);

module.exports = AiDiscussion;
