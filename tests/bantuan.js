// Alat bantu integration test: mengirim permintaan dan menyiapkan data di database uji.
const bcrypt = require('bcrypt');
const request = require('supertest');
const app = require('../src/app');
const { sequelize, User, NewsArticle, AnalysisJournal } = require('../src/models');
const { buatPasanganToken } = require('../src/utils/token');
const { cocokkanKontrak } = require('./persiapan/kontrak');

const SANDI = 'Belajar2026';
const HASH_SANDI = bcrypt.hashSync(SANDI, 4); // putaran hash dikecilkan supaya test cepat

// Mengirim permintaan ke /api, lalu memastikan responsnya sesuai dokumentasi OpenAPI
// dan tidak pernah memuat kolom rahasia. Isi lewat dengan gateway untuk mengirim melalui gateway.
async function kirim(method, alamat, { token, isi, lewat = app } = {}) {
  const permintaan = request(lewat)[method](`/api${alamat}`);
  if (token) permintaan.set('Authorization', `Bearer ${token}`);
  const res = await permintaan.send(isi);
  cocokkanKontrak(method, alamat, res);
  expect(res.text).not.toMatch(/password_hash|refresh_token_hash|google_sub/);
  return res;
}

// Mengosongkan semua tabel. Ditolak bila database-nya bukan database uji di komputer ini.
async function kosongkanDatabase() {
  if (sequelize.config.host !== '127.0.0.1') throw new Error('Test hanya boleh memakai database uji');
  await sequelize.query(
    'TRUNCATE users, news_articles, analysis_journals, bookmarks, ai_discussions RESTART IDENTITY CASCADE'
  );
}

let nomor = 0;

// Membuat akun langsung di database beserta access token-nya, tanpa lewat endpoint login.
async function buatPengguna(data = {}) {
  nomor += 1;
  const user = await User.create({
    nama_lengkap: `Pengguna Uji ${nomor}`,
    email: `pengguna${nomor}@example.com`,
    password_hash: HASH_SANDI,
    interests: ['EDUKASI'],
    ...data,
  });
  return { id: user.id_user, email: user.email, token: buatPasanganToken(user.id_user).access_token };
}

const FORM_BERITA = {
  title: 'Mengenal Indeks Saham untuk Pemula',
  category: 'EDUKASI',
  summary: 'Penjelasan singkat tentang indeks saham.',
  content: 'Indeks saham menggambarkan pergerakan harga sekumpulan saham. '.repeat(5).trim(),
};
const FORM_JURNAL = { ...FORM_BERITA, title: 'Jurnal Pasar Saham Hari Ini', category: 'SAHAM_IDX', edition: 'PAGI' };

function buatBerita(penulis, data) {
  return NewsArticle.create({ ...FORM_BERITA, read_minutes: 1, created_by: penulis.id, ...data });
}

function buatJurnal(penulis, data) {
  return AnalysisJournal.create({ ...FORM_JURNAL, read_minutes: 1, created_by: penulis.id, ...data });
}

// Nama kolom yang ditolak validasi, misalnya ['email', 'password'].
const kolomSalah = (res) => res.body.errors.map((e) => e.field);

module.exports = {
  app, sequelize, SANDI, FORM_BERITA, FORM_JURNAL,
  kirim, kosongkanDatabase, buatPengguna, buatBerita, buatJurnal, kolomSalah,
};
