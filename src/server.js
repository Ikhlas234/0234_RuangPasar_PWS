// Titik masuk saat dijalankan dengan npm start.
const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server RuangPasar berjalan di http://localhost:${PORT}/api/status`);
  console.log(`Dokumentasi Swagger: http://localhost:${PORT}/api-docs`);
});
