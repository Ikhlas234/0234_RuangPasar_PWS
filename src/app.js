// Susunan aplikasi Express, dipisah dari server.js supaya bisa dipakai tanpa membuka port.
const express = require('express');
const helmet = require('helmet');
const routes = require('./routes');
const dokumentasi = require('./docs/swagger');
const { tidakDitemukan, penanganError } = require('./middleware/penangananError');

const app = express();

// Di Vercel, alamat IP asli pengunjung diteruskan oleh satu proxy di depan aplikasi.
if (process.env.VERCEL) app.set('trust proxy', 1);

app.use(helmet());
app.use(express.json());
app.use(dokumentasi);
app.use('/api', routes);
app.use(tidakDitemukan);
app.use(penanganError);

module.exports = app;
