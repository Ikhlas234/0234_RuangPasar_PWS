// Aturan khusus berita.
const newsRepository = require('../repositories/newsRepository');
const { buatKontenService } = require('./kontenService');

// for_you=true menampilkan berita sesuai minat pengguna. Bila category juga diisi, category yang dipakai.
function susunSaringan({ category, for_you }, user) {
  if (category) return { category };
  return for_you === 'true' ? { category: user.interests } : {};
}

module.exports = buatKontenService({
  repository: newsRepository,
  kolomForm: ['title', 'category', 'tag_label', 'summary', 'content', 'image_url', 'source_url', 'is_featured'],
  susunSaringan,
  pesanTidakAda: 'Berita tidak ditemukan',
});
