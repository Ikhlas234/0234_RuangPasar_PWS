// Aturan khusus jurnal.
const journalRepository = require('../repositories/journalRepository');
const { buatKontenService } = require('./kontenService');

function susunSaringan({ category, edition }) {
  return { ...(category && { category }), ...(edition && { edition }) };
}

module.exports = buatKontenService({
  repository: journalRepository,
  kolomForm: ['title', 'category', 'edition', 'summary', 'content', 'cover_image_url', 'is_featured'],
  susunSaringan,
  pesanTidakAda: 'Jurnal tidak ditemukan',
});
