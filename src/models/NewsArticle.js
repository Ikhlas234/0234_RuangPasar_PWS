// Berita pasar yang ditulis ADMIN.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { KATEGORI_BERITA } = require('../config/kategori');

const NewsArticle = sequelize.define(
  'NewsArticle',
  {
    id_news: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING(200), allowNull: false },
    category: { type: DataTypes.STRING(30), allowNull: false, validate: { isIn: [KATEGORI_BERITA] } },
    tag_label: { type: DataTypes.STRING(50) },
    summary: { type: DataTypes.STRING(300), allowNull: false },
    content: { type: DataTypes.TEXT, allowNull: false },
    image_url: { type: DataTypes.STRING(500) },
    source_url: { type: DataTypes.STRING(500) },
    read_minutes: { type: DataTypes.SMALLINT, allowNull: false },
    is_featured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    created_by: { type: DataTypes.INTEGER, allowNull: false },
  },
  { tableName: 'news_articles', indexes: [{ fields: ['category', 'created_at'] }] }
);

module.exports = NewsArticle;
