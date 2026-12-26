// Dijalankan sekali sebelum semua test: menyalakan database uji lalu membuat tabelnya
// lewat migration yang sama dengan database asli.
// PGlite adalah PostgreSQL yang berjalan di memori, jadi database Supabase tidak pernah tersentuh
// dan semua data uji hilang sendiri setelah test selesai.
const { execFile } = require('child_process');
const path = require('path');
const { promisify } = require('util');
const { PGlite } = require('@electric-sql/pglite');
const { PGLiteSocketServer } = require('@electric-sql/pglite-socket');

module.exports = async () => {
  const db = await PGlite.create();
  const server = new PGLiteSocketServer({ db, host: '127.0.0.1', port: 0, maxConnections: 20 });
  await server.start();

  // Nilai yang sudah diisi di sini tidak ditimpa oleh file .env.
  Object.assign(process.env, {
    DATABASE_URL: `postgresql://postgres:postgres@${server.getServerConn()}/postgres`,
    DB_SSL: 'false',
    JWT_SECRET: 'kunci-khusus-test-bukan-kunci-server-asli',
    ANTHROPIC_API_KEY: 'kunci-palsu-untuk-test',
  });

  const akar = path.join(__dirname, '..', '..');
  const sequelizeCli = path.join(akar, 'node_modules', 'sequelize-cli', 'lib', 'sequelize');
  await promisify(execFile)(process.execPath, [sequelizeCli, 'db:migrate'], { cwd: akar });
  globalThis.databaseUji = { db, server };
};
