// Akun pengguna (USER) dan pengelola konten (ADMIN).
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const User = sequelize.define(
  'User',
  {
    id_user: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nama_lengkap: { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING(150), allowNull: false, unique: true },
    password_hash: { type: DataTypes.STRING(255) }, // kosong untuk akun Google
    google_sub: { type: DataTypes.STRING(64), unique: true },
    auth_provider: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: 'EMAIL',
      validate: { isIn: [['EMAIL', 'GOOGLE']] },
    },
    role: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: 'USER',
      validate: { isIn: [['USER', 'ADMIN']] },
    },
    // Di database berupa teks dipisah koma, di kode berupa array.
    interests: {
      type: DataTypes.STRING(255),
      allowNull: false,
      defaultValue: '',
      get() {
        const isi = this.getDataValue('interests');
        return isi ? isi.split(',') : [];
      },
      set(nilai) {
        this.setDataValue('interests', Array.isArray(nilai) ? nilai.join(',') : nilai);
      },
    },
    avatar_url: { type: DataTypes.STRING(500) },
    refresh_token_hash: { type: DataTypes.CHAR(64) },
  },
  {
    tableName: 'users',
    // Kolom rahasia tidak ikut terambil kecuali diminta lewat User.scope('denganRahasia').
    defaultScope: { attributes: { exclude: ['password_hash', 'refresh_token_hash', 'google_sub'] } },
    scopes: { denganRahasia: {} },
    validate: {
      akunEmailWajibBersandi() {
        // Dilewati bila password_hash memang tidak ikut diambil dari database.
        if (!this.isNewRecord && this.getDataValue('password_hash') === undefined) return;
        if (this.auth_provider === 'EMAIL' && !this.password_hash) {
          throw new Error('Akun EMAIL wajib memiliki kata sandi');
        }
      },
    },
  }
);

module.exports = User;
