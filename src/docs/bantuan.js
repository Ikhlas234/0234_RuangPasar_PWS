// Alat bantu untuk menulis dokumentasi OpenAPI tanpa mengulang bagian yang sama di setiap endpoint.
const skema = (nama) => ({ $ref: `#/components/schemas/${nama}` });

// Respons error yang isinya sama di semua endpoint, lihat components.responses di skema.js.
const NAMA_GAGAL = {
  400: 'DataTidakValid',
  401: 'BelumLogin',
  403: 'BukanAdmin',
  404: 'TidakDitemukan',
  409: 'Konflik',
  429: 'TerlaluBanyak',
  500: 'KesalahanServer',
  503: 'TidakTersedia',
};

// Bentuk respons sukses: { success, message, data, meta? }
function responSukses(message, data, berhalaman) {
  const properties = {
    success: { type: 'boolean', example: true },
    message: { type: 'string', example: message },
    data: data || { type: 'object', nullable: true, example: null },
  };
  if (berhalaman) properties.meta = skema('Meta');
  return {
    description: message,
    content: { 'application/json': { schema: { type: 'object', required: Object.keys(properties), properties } } },
  };
}

// Menyusun satu endpoint. Endpoint butuh token kecuali publik: true.
function endpoint({ tag, summary, description, publik, parameters, body, status = 200, message, data, berhalaman, gagal = [] }) {
  const responses = { [status]: responSukses(message, data, berhalaman) };
  const daftarGagal = publik ? [...gagal, 500] : [401, ...gagal, 500];
  for (const kode of daftarGagal) responses[kode] = { $ref: `#/components/responses/${NAMA_GAGAL[kode]}` };

  const operasi = { tags: [tag], summary, security: publik ? [] : [{ bearerAuth: [] }], responses };
  if (description) operasi.description = description;
  if (parameters) operasi.parameters = parameters;
  if (body) operasi.requestBody = { required: true, content: { 'application/json': { schema: skema(body) } } };
  return operasi;
}

const daftarDari = (nama) => ({ type: 'array', items: skema(nama) });

function parameterQuery(name, description, schema) {
  return { name, in: 'query', description, schema };
}

const PARAMETER_ID = [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 }, example: 1 }];

function parameterDaftar(cariDi) {
  return [
    parameterQuery('q', `Kata kunci, dicari di ${cariDi}`, { type: 'string', maxLength: 100 }),
    parameterQuery('page', 'Nomor halaman', { type: 'integer', minimum: 1, default: 1 }),
    parameterQuery('limit', 'Jumlah item per halaman', { type: 'integer', minimum: 1, maximum: 100, default: 20 }),
  ];
}

module.exports = { skema, endpoint, daftarDari, parameterQuery, parameterDaftar, PARAMETER_ID };
