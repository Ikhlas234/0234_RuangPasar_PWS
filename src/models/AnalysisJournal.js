// Jurnal analisis edisi Pagi/Siang/Sore yang ditulis ADMIN.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { KATEGORI_JURNAL, EDISI_JURNAL } = require('../config/kategori');

const AnalysisJournal = sequelize.define(
  'AnalysisJournal',
  {
    id_journal: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING(200), allowNull: false },
    category: { type: DataTypes.STRING(30), allowNull: false, validate: { isIn: [KATEGORI_JURNAL] } },
    edition: { type: DataTypes.STRING(5), allowNull: false, validate: { isIn: [EDISI_JURNAL] } },
    summary: { type: DataTypes.STRING(300), allowNull: false },
    content: { type: DataTypes.TEXT, allowNull: false },
    cover_image_url: { type: DataTypes.STRING(500) },
    read_minutes: { type: DataTypes.SMALLINT, allowNull: false },
    is_featured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    created_by: { type: DataTypes.INTEGER, allowNull: false },
  },
  { tableName: 'analysis_journals', indexes: [{ fields: ['category', 'created_at'] }] }
);

module.exports = AnalysisJournal;
