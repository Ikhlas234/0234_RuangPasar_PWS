// Operasi data tabel news_articles.
const { NewsArticle } = require('../models');
const { buatKontenRepository } = require('./kontenRepository');

module.exports = buatKontenRepository(NewsArticle, 'id_news');
