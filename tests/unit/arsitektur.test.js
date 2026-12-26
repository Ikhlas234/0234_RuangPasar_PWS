// Menjaga pembagian lapisan: route -> controller -> service -> repository -> model.
// Test ini gagal bila sebuah lapisan memanggil lapisan yang bukan tugasnya.
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', '..', 'src');

const LARANGAN = {
  routes: ['services', 'repositories', 'models', 'sequelize'],
  middleware: ['repositories', 'models', 'sequelize'],
  controllers: ['repositories', 'models', 'sequelize'],
  services: ['controllers', 'middleware', 'models', 'sequelize', 'express', 'utils/respon'],
  repositories: ['controllers', 'middleware', 'services', 'express', 'utils/respon'],
};

const semuaFile = Object.entries(LARANGAN).flatMap(([folder, dilarang]) =>
  fs.readdirSync(path.join(SRC, folder)).map((file) => ({ file: `${folder}/${file}`, dilarang }))
);

test.each(semuaFile)('$file hanya memakai lapisan yang boleh', ({ file, dilarang }) => {
  const kode = fs.readFileSync(path.join(SRC, file), 'utf8');
  const dipakai = [...kode.matchAll(/require\('([^']+)'\)/g)].map((cocok) => cocok[1].replace(/^(\.\.?\/)+/, ''));
  const melanggar = dipakai.filter((nama) => dilarang.some((d) => nama === d || nama.startsWith(`${d}/`)));
  expect(melanggar).toEqual([]);
});
