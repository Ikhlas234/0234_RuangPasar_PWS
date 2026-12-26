// Pengaturan sequelize-cli. Diambil dari koneksi milik server, supaya alamat database hanya diatur di satu tempat.
const { config, options } = require('../src/config/database');

const { host, port, username, password, database } = config;
const { dialect, dialectOptions } = options;

module.exports = { host, port, username, password, database, dialect, dialectOptions, logging: false };
