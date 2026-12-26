// Daftar layanan di belakang gateway dan alamat yang ditangani masing-masing.
// Alya AI dipisah karena jawabannya bisa memakan waktu 30 detik. Dengan proses sendiri,
// gangguan pada Alya tidak ikut memperlambat login, berita, dan fitur lain.
function daftarLayanan(env = process.env) {
  const utama = env.URL_LAYANAN_UTAMA || 'http://127.0.0.1:3000';
  const alya = env.URL_LAYANAN_ALYA || utama;
  // Diperiksa dari atas, jadi alamat yang lebih khusus ditulis lebih dulu.
  return [
    { nama: 'alya', url: alya, awalan: ['/api/ai'] },
    { nama: 'utama', url: utama, awalan: ['/api', '/api-docs', '/openapi.json'] },
  ];
}

// /api/ai cocok dengan /api/ai dan /api/ai/discussions, tetapi tidak dengan /api/aibon.
function cariLayanan(layanan, alamat) {
  const cocok = (awalan) => alamat === awalan || alamat.startsWith(`${awalan}/`);
  return layanan.find(({ awalan }) => awalan.some(cocok));
}

module.exports = { daftarLayanan, cariLayanan };
