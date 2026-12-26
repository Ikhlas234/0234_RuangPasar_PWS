// Titik masuk gateway: npm run gateway
require('dotenv').config({ quiet: true });
const { buatGateway } = require('./app');
const { daftarLayanan } = require('./layanan');
const { jelaskanGagalMenyala } = require('../src/utils/port');

const PORT = process.env.GATEWAY_PORT || 8080;
const layanan = daftarLayanan();

buatGateway({ layanan }).listen(PORT, () => {
  console.log(`Gateway RuangPasar berjalan di http://localhost:${PORT}/api-docs`);
  for (const { nama, url, awalan } of layanan) console.log(`${awalan.join(', ')} -> layanan ${nama} (${url})`);
}).on('error', jelaskanGagalMenyala('Gateway RuangPasar', PORT));
