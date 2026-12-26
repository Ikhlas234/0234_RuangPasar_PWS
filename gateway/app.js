// Gateway: satu-satunya pintu masuk ke RuangPasar API.
// Urutan pemeriksaan: jumlah permintaan -> alamat -> token -> diteruskan ke layanan.
const express = require('express');
const helmet = require('helmet');
const { gagal } = require('../src/utils/respon');
const { daftarLayanan, cariLayanan } = require('./layanan');
const { batasiPerMenit, periksaToken } = require('./pemeriksaan');
const { buatPenerus } = require('./penerus');

// Satu baris log per permintaan, untuk menelusuri permintaan mana yang gagal dan di layanan mana.
// Isi parameter tidak dicatat karena bisa memuat data pengguna.
function catatPermintaan(catat) {
  return (req, res, next) => {
    const mulai = Date.now();
    res.on('close', () => {
      const tujuan = req.diteruskan ? req.layanan.nama : 'dijawab gateway';
      catat(`${req.method} ${req.alamat} ${res.statusCode} ${Date.now() - mulai}ms -> ${tujuan}`);
    });
    next();
  };
}

function buatGateway({ layanan = daftarLayanan(), batasWaktuMs = 35000, catat = console.log } = {}) {
  const app = express();
  const teruskan = buatPenerus(batasWaktuMs);

  // IP pengunjung hanya dibaca dari X-Forwarded-For bila dikirim reverse proxy di komputer yang sama.
  app.set('trust proxy', 'loopback');

  app.use((req, res, next) => {
    // Disamakan dengan cara Express di layanan membaca alamat: huruf besar dan / di akhir diabaikan.
    req.alamat = req.path.toLowerCase().replace(/(.)\/+$/, '$1');
    next();
  });
  app.use(catatPermintaan(catat));
  app.use(helmet());
  app.use(batasiPerMenit(100));
  app.use('/api/auth', batasiPerMenit(20)); // lebih ketat, untuk mencegah tebak sandi dan pendaftaran massal

  app.get('/', (req, res) => res.redirect('/api-docs'));
  app.use((req, res, next) => {
    req.layanan = cariLayanan(layanan, req.alamat);
    return req.layanan ? next() : gagal(res, 404, 'Endpoint tidak ditemukan');
  });
  app.use(periksaToken);
  app.use((req, res) => {
    req.diteruskan = true;
    teruskan(req, res);
  });

  return app;
}

module.exports = { buatGateway };
