// Menjaga pembagian lapisan: route -> controller -> service -> repository -> model.
// Test ini gagal bila sebuah lapisan memanggil lapisan yang bukan tugasnya.
const fs = require('fs');
const path = require('path');

const AKAR = path.join(__dirname, '..', '..');

const LARANGAN = {
  'src/routes': ['services', 'repositories', 'models', 'sequelize'],
  'src/middleware': ['repositories', 'models', 'sequelize'],
  'src/controllers': ['repositories', 'models', 'sequelize'],
  'src/services': ['controllers', 'middleware', 'models', 'sequelize', 'express', 'utils/respon'],
  'src/repositories': ['controllers', 'middleware', 'services', 'express', 'utils/respon'],
  // Gateway adalah program terpisah, jadi hanya boleh memakai alat bantu, bukan isi API.
  gateway: ['controllers', 'middleware', 'routes', 'services', 'repositories', 'models', 'sequelize'],
};

const semuaFile = Object.entries(LARANGAN).flatMap(([folder, dilarang]) =>
  fs.readdirSync(path.join(AKAR, folder)).map((file) => ({ file: `${folder}/${file}`, dilarang }))
);

test.each(semuaFile)('$file hanya memakai lapisan yang boleh', ({ file, dilarang }) => {
  const kode = fs.readFileSync(path.join(AKAR, file), 'utf8');
  const dipakai = [...kode.matchAll(/require\('([^']+)'\)/g)].map((cocok) => cocok[1].replace(/^(\.\.?\/)+(src\/)?/, ''));
  const melanggar = dipakai.filter((nama) => dilarang.some((d) => nama === d || nama.startsWith(`${d}/`)));
  expect(melanggar).toEqual([]);
});
