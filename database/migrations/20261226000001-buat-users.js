// Tabel users: akun pengguna (USER) dan pengelola konten (ADMIN).
const { pasangCheck, aktifkanRls, hapusTabelKosong } = require('../bantuan');

module.exports = {
  async up(queryInterface, { DataTypes }) {
    await queryInterface.createTable('users', {
      id_user: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      nama_lengkap: { type: DataTypes.STRING(100), allowNull: false },
      email: { type: DataTypes.STRING(150), allowNull: false, unique: true },
      password_hash: { type: DataTypes.STRING(255) }, // kosong untuk akun Google
      google_sub: { type: DataTypes.STRING(64), unique: true },
      auth_provider: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'EMAIL' },
      role: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'USER' },
      interests: { type: DataTypes.STRING(255), allowNull: false, defaultValue: '' },
      avatar_url: { type: DataTypes.STRING(500) },
      refresh_token_hash: { type: DataTypes.CHAR(64) },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });
    await pasangCheck(queryInterface, 'users', 'users_role_check', "role IN ('USER', 'ADMIN')");
    await pasangCheck(queryInterface, 'users', 'users_auth_provider_check', "auth_provider IN ('EMAIL', 'GOOGLE')");
    await pasangCheck(
      queryInterface, 'users', 'users_password_check', "auth_provider <> 'EMAIL' OR password_hash IS NOT NULL"
    );
    await aktifkanRls(queryInterface, 'users');
    // Tabel milik sequelize-cli yang mencatat migration mana saja yang sudah dijalankan.
    await aktifkanRls(queryInterface, '"SequelizeMeta"');
  },

  down: (queryInterface) => hapusTabelKosong(queryInterface, 'users'),
};
