// Meneruskan permintaan ke layanan tujuan dan mengirim balik jawabannya apa adanya.
const { createProxyServer } = require('http-proxy-3');
const { gagal } = require('../src/utils/respon');

function buatPenerus(batasWaktuMs) {
  const proxy = createProxyServer({ changeOrigin: true, proxyTimeout: batasWaktuMs });

  return function teruskan(req, res) {
    const { url, nama } = req.layanan;
    const mulai = Date.now();
    // Ditimpa dengan IP hasil pemeriksaan gateway, supaya pengunjung tidak bisa memalsukan
    // alamatnya untuk menghindari batas percobaan login.
    const headers = { 'x-forwarded-for': req.ip };

    proxy.web(req, res, { target: url, headers }, (err) => {
      console.error(`Layanan ${nama} gagal: ${err.code || err.message}`);
      if (res.headersSent) return res.destroy();
      return Date.now() - mulai >= batasWaktuMs
        ? gagal(res, 504, 'Layanan terlalu lama menjawab, silakan coba lagi')
        : gagal(res, 502, 'Layanan sedang tidak bisa dihubungi, silakan coba lagi');
    });
  };
}

module.exports = { buatPenerus };
