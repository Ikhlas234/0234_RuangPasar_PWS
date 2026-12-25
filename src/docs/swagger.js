// Menyajikan dokumentasi: Swagger UI di /api-docs dan dokumen OpenAPI di /openapi.json.
const express = require('express');
const helmet = require('helmet');
const dokumen = require('./openapi');

// Swagger UI dimuat dari CDN supaya tidak bergantung pada file statis di Vercel.
const CDN = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0';

const HALAMAN = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Dokumentasi RuangPasar API</title>
  <link rel="stylesheet" href="${CDN}/swagger-ui.css">
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="${CDN}/swagger-ui-bundle.js"></script>
  <script src="/api-docs/mulai.js"></script>
</body>
</html>`;

const SKRIP = "SwaggerUIBundle({ url: '/openapi.json', dom_id: '#swagger-ui', deepLinking: true, validatorUrl: null });";

// Helmet hanya mengizinkan skrip dari server sendiri, jadi khusus halaman ini CDN ikut diizinkan.
const izinkanCdn = helmet.contentSecurityPolicy({
  directives: { 'script-src': ["'self'", 'https://cdn.jsdelivr.net'], 'upgrade-insecure-requests': null },
});

const router = express.Router();
// Alamat utama diarahkan ke dokumentasi, supaya link server langsung menampilkan sesuatu.
router.get('/', (req, res) => res.redirect('/api-docs'));
router.get('/openapi.json', (req, res) => res.json(dokumen));
router.get('/api-docs', izinkanCdn, (req, res) => res.type('html').send(HALAMAN));
router.get('/api-docs/mulai.js', (req, res) => res.type('js').send(SKRIP));

module.exports = router;
