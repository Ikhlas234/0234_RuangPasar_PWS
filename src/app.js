// Susunan aplikasi Express, dipisah dari server.js supaya bisa dipakai tanpa membuka port.
const express = require('express');
const helmet = require('helmet');
const routes = require('./routes');
const dokumentasi = require('./docs/swagger');
const { tidakDitemukan, penanganError } = require('./middleware/penangananError');

const app = express();

// Alamat IP asli pengunjung diteruskan oleh proxy di depan aplikasi: satu proxy di Vercel,
// atau gateway yang berjalan di komputer yang sama. Tanpa ini semua pengunjung lewat gateway
// dianggap satu orang, sehingga batas percobaan login dipakai bersama.
app.set('trust proxy', process.env.VERCEL ? 1 : 'loopback');

app.use(helmet());
app.use(express.json());
app.use(dokumentasi);
app.use('/api', routes);
app.use(tidakDitemukan);
app.use(penanganError);

module.exports = app;
