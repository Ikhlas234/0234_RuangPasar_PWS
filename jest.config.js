// Pengaturan Jest. Jalankan dengan npm test.
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  globalSetup: '<rootDir>/tests/persiapan/mulai.js',
  globalTeardown: '<rootDir>/tests/persiapan/selesai.js',
  maxWorkers: 1, // berkas test dijalankan bergantian karena memakai satu database uji
  transform: {}, // kode ditulis dalam CommonJS, jadi tidak perlu diubah Babel
  clearMocks: true,
  restoreMocks: true,
  collectCoverageFrom: ['{src,gateway}/**/*.js', '!**/server.js', '!src/docs/**'],
};
