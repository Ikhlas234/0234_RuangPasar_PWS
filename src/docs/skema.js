// Bentuk data (components) yang dirujuk oleh semua endpoint.
const { skema } = require('./bantuan');
const { KATEGORI_BERITA, KATEGORI_MINAT, KATEGORI_JURNAL, EDISI_JURNAL } = require('../config/kategori');
const { DISCLAIMER } = require('../utils/alya');

const teks = (example, lain) => ({ type: 'string', example, ...lain });
const angka = (example, lain) => ({ type: 'integer', example, ...lain });
const pilihan = (daftar, example = daftar[0]) => ({ type: 'string', enum: daftar, example });
const boleh = (isi) => ({ ...isi, nullable: true }); // boleh null
const url = (example) => boleh(teks(example, { format: 'uri', maxLength: 500 }));
const objek = (properties, required = Object.keys(properties)) =>
  required.length ? { type: 'object', required, properties } : { type: 'object', properties };

const WAKTU = {
  created_at: teks('2026-12-25T03:00:00.000Z', { format: 'date-time' }),
  updated_at: teks('2026-12-25T03:00:00.000Z', { format: 'date-time' }),
};
const MINAT = { type: 'array', minItems: 1, items: pilihan(KATEGORI_MINAT), example: ['SAHAM_IDX', 'EDUKASI'] };
const NAMA = teks('Dimas Pratama', { minLength: 3, maxLength: 100 });
const EMAIL = teks('dimas@example.com', { format: 'email', maxLength: 150 });
const SANDI = teks('Belajar2026', { format: 'password', minLength: 8, description: 'Harus berisi huruf dan angka' });
const CATATAN = boleh(teks('Baca lagi sebelum ujian', { maxLength: 2000 }));
const TOKEN = teks('eyJhbGciOiJIUzI1NiIs...');
const ROLE = pilihan(['USER', 'ADMIN']);

const ISI_PANJANG =
  'Indeks saham menggambarkan pergerakan harga sekumpulan saham yang dipilih dengan aturan tertentu. ' +
  'Investor memakainya untuk melihat arah pasar secara umum, lalu membandingkannya dengan kinerja saham atau ' +
  'reksa dana yang dimiliki sebelum mengambil keputusan.';

// ---- Kolom berita dan jurnal ----
const judul = teks('Mengenal Indeks Saham untuk Pemula', { minLength: 10, maxLength: 200 });
const ringkasan = teks('Penjelasan singkat tentang indeks saham dan cara membacanya.', { minLength: 20, maxLength: 300 });
const unggulan = { type: 'boolean', default: false, example: false };

const FORM_BERITA = {
  title: judul,
  category: pilihan(KATEGORI_BERITA, 'EDUKASI'),
  tag_label: boleh(teks('Belajar', { maxLength: 50 })),
  summary: ringkasan,
  content: teks(ISI_PANJANG, { minLength: 100 }),
  image_url: url('https://example.com/gambar.jpg'),
  source_url: url('https://example.com/sumber'),
  is_featured: unggulan,
};
const FORM_JURNAL = {
  title: judul,
  category: pilihan(KATEGORI_JURNAL),
  edition: pilihan(EDISI_JURNAL),
  summary: ringkasan,
  content: teks(ISI_PANJANG, { minLength: 200 }),
  cover_image_url: url('https://example.com/sampul.jpg'),
  is_featured: unggulan,
};
const TAMBAHAN_KONTEN = {
  read_minutes: angka(1, { description: 'Dihitung server, 200 kata per menit' }),
  ...WAKTU,
  penulis: teks('Nadia Putri'),
  bookmark_id: boleh(angka(5, { description: 'Terisi bila konten ini sudah Anda bookmark' })),
};

// Kartu di daftar tidak memuat isi lengkap.
function skemaKonten(kolomId, { content, ...form }) {
  const kartu = { [kolomId]: angka(1), ...form, ...TAMBAHAN_KONTEN };
  return { kartu: objek(kartu), detail: objek({ ...kartu, content }) };
}
const berita = skemaKonten('id_news', FORM_BERITA);
const jurnal = skemaKonten('id_journal', FORM_JURNAL);

// ---- Rujukan ke berita atau jurnal, dipakai bookmark dan riwayat Alya AI ----
const RUJUKAN = { news_id: boleh(angka(1)), journal_id: boleh(angka(null)) };
const kontenDirujuk = (description, tambahan) => ({
  type: 'object',
  nullable: true,
  description: `${description}. Berita memuat id_news, jurnal memuat id_journal dan edition`,
  properties: {
    id_news: angka(1),
    id_journal: angka(1),
    title: judul,
    category: teks('EDUKASI'),
    edition: pilihan(EDISI_JURNAL),
    ...tambahan,
  },
  example: { id_news: 1, title: 'Mengenal Indeks Saham untuk Pemula', category: 'EDUKASI' },
});

const RIWAYAT = {
  id_discussion: angka(1),
  ...RUJUKAN,
  mode: pilihan(['TANYA', 'RINGKAS']),
  title: teks('Apa itu indeks saham?', { maxLength: 120 }),
  user_prompt: teks('Apa itu indeks saham?'),
  personal_note: CATATAN,
  ...WAKTU,
  konten: kontenDirujuk('Berita atau jurnal yang ditanyakan. Null bila tidak ada atau sudah dihapus'),
};

const AKUN = { id_user: angka(2), nama_lengkap: NAMA, email: EMAIL, role: ROLE, interests: MINAT };

const schemas = {
  Meta: objek({ page: angka(1), limit: angka(20), total: angka(21) }),
  Gagal: objek({
    success: { type: 'boolean', example: false },
    message: teks('Data tidak ditemukan'),
    data: { type: 'object', nullable: true, example: null },
  }),
  GagalValidasi: {
    allOf: [
      skema('Gagal'),
      objek({ errors: { type: 'array', items: objek({ field: teks('email'), message: teks('Format email tidak valid') }) } }, []),
    ],
  },

  Register: objek({ nama_lengkap: NAMA, email: EMAIL, password: SANDI, interests: MINAT }),
  Login: objek({ email: teks('dimas@example.com', { format: 'email' }), password: teks('Belajar2026', { format: 'password' }) }),
  RefreshToken: objek({ refresh_token: TOKEN }),
  Akun: objek(AKUN),
  PasanganToken: objek({ access_token: TOKEN, refresh_token: TOKEN }),
  HasilLogin: objek({ access_token: TOKEN, refresh_token: TOKEN, user: skema('Akun') }),

  FormBerita: objek(FORM_BERITA, ['title', 'category', 'summary', 'content']),
  KartuBerita: berita.kartu,
  Berita: berita.detail,
  FormJurnal: objek(FORM_JURNAL, ['title', 'category', 'edition', 'summary', 'content']),
  KartuJurnal: jurnal.kartu,
  Jurnal: jurnal.detail,

  FormBookmark: {
    ...objek({ news_id: boleh(angka(1)), journal_id: boleh(angka(1)), personal_note: CATATAN }, []),
    description: 'Isi tepat satu: news_id atau journal_id',
    example: { news_id: 1, personal_note: 'Baca lagi sebelum ujian' },
  },
  UbahCatatan: objek({ personal_note: CATATAN }),
  Bookmark: objek({
    id_bookmark: angka(1),
    ...RUJUKAN,
    personal_note: CATATAN,
    ...WAKTU,
    type: pilihan(['news', 'journal']),
    konten: kontenDirujuk('Berita atau jurnal yang disimpan', {
      summary: ringkasan,
      image_url: url('https://example.com/gambar.jpg'),
      cover_image_url: url('https://example.com/sampul.jpg'),
      read_minutes: angka(1),
    }),
  }),

  TambahPengguna: objek({ nama_lengkap: NAMA, email: teks('rani@example.com', { format: 'email', maxLength: 150 }), password: SANDI, role: ROLE, interests: MINAT }),
  UbahPengguna: objek({ nama_lengkap: NAMA, email: EMAIL, role: ROLE, interests: MINAT }),
  Pengguna: objek({ ...AKUN, auth_provider: pilihan(['EMAIL', 'GOOGLE']), ...WAKTU }),

  TanyaAlya: {
    ...objek(
      {
        mode: pilihan(['TANYA', 'RINGKAS']),
        user_prompt: teks('Apa itu indeks saham?', { minLength: 5, maxLength: 500 }),
        news_id: boleh(angka(1)),
        journal_id: boleh(angka(1)),
      },
      ['mode', 'user_prompt']
    ),
    description: 'Paling banyak satu dari news_id atau journal_id. Mode RINGKAS wajib mengisi salah satunya',
    example: { mode: 'TANYA', user_prompt: 'Apa itu indeks saham?' },
  },
  UbahRiwayat: objek({ title: teks('Belajar indeks saham', { minLength: 3, maxLength: 120 }), personal_note: CATATAN }),
  KartuRiwayat: objek(RIWAYAT),
  Riwayat: objek({
    ...RIWAYAT,
    ai_answer: teks('Indeks saham adalah ukuran pergerakan harga sekumpulan saham.'),
    disclaimer: teks(DISCLAIMER),
  }),
};

function responGagal(description, message, nama = 'Gagal') {
  const example = { success: false, message, data: null };
  if (nama === 'GagalValidasi') example.errors = [{ field: 'email', message: 'Format email tidak valid' }];
  return { description, content: { 'application/json': { schema: skema(nama), example } } };
}

const responses = {
  DataTidakValid: responGagal('Data yang dikirim tidak valid', 'Data yang dikirim tidak valid', 'GagalValidasi'),
  BelumLogin: responGagal('Token tidak ada, salah, atau kedaluwarsa', 'Token akses tidak valid atau sudah kedaluwarsa'),
  BukanAdmin: responGagal('Fitur ini khusus ADMIN', 'Anda tidak memiliki akses ke fitur ini'),
  TidakDitemukan: responGagal('Data tidak ditemukan', 'Data tidak ditemukan'),
  Konflik: responGagal('Bertentangan dengan data yang sudah ada', 'Email sudah terdaftar'),
  TerlaluBanyak: responGagal('Batas jumlah permintaan tercapai', 'Terlalu banyak percobaan login, coba lagi dalam 1 menit'),
  KesalahanServer: responGagal('Kesalahan pada server', 'Terjadi kesalahan pada server'),
  TidakTersedia: responGagal('Layanan sedang tidak tersedia', 'Alya AI sedang tidak tersedia, silakan coba lagi'),
};

const securitySchemes = {
  bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'Tempel access_token dari POST /auth/login' },
};

module.exports = { schemas, responses, securitySchemes };
