// Susunan aplikasi Express, dipisah dari server.js supaya bisa dipakai tanpa membuka port.
const express = require('express');
const helmet = require('helmet');
const routes = require('./routes');
const { tidakDitemukan, penanganError } = require('./middleware/penangananError');

const app = express();

app.use(helmet());
app.use(express.json());
app.use('/api', routes);
app.use(tidakDitemukan);
app.use(penanganError);

module.exports = app;
