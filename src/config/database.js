// Koneksi Sequelize ke PostgreSQL. Semua nilai rahasia dibaca dari environment variable.
require('dotenv').config({ quiet: true });
const pg = require('pg');
const { Sequelize } = require('sequelize');

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL belum diisi di file .env');
}

// Koneksi selalu terenkripsi bila DB_SSL bukan "false". Identitas server hanya bisa diperiksa
// bila sertifikat CA Supabase diisi, karena sertifikatnya tidak dikenal bawaan Node.js.
function aturSsl() {
  if (process.env.DB_SSL === 'false') return false;
  const ca = process.env.DB_SSL_CA;
  return ca
    ? { require: true, rejectUnauthorized: true, ca: ca.replace(/\\n/g, '\n') }
    : { require: true, rejectUnauthorized: false };
}

const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: 'postgres',
  dialectModule: pg, // disebut langsung supaya library pg ikut terbawa saat deploy ke Vercel
  dialectOptions: { ssl: aturSsl() },
  pool: { max: 5, min: 0, idle: 10000 },
  logging: false,
  define: {
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
});

module.exports = sequelize;
