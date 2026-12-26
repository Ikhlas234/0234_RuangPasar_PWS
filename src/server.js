// Titik masuk saat dijalankan dengan npm start.
const app = require('./app');
const { jelaskanGagalMenyala } = require('./utils/port');

const PORT = process.env.PORT || 3000;
// Isi API_HOST=127.0.0.1 supaya API hanya bisa dibuka lewat gateway di komputer yang sama.
const { API_HOST } = process.env;

app.listen(PORT, API_HOST, () => {
  console.log(`Server RuangPasar berjalan di http://localhost:${PORT}/api/status`);
  console.log(`Dokumentasi Swagger: http://localhost:${PORT}/api-docs`);
}).on('error', jelaskanGagalMenyala('Server RuangPasar', PORT));
