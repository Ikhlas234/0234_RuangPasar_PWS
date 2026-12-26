// Mencocokkan respons API dengan dokumentasi OpenAPI, supaya Swagger selalu sesuai dengan kode.
const Ajv = require('ajv');
const dokumen = require('../../src/docs/openapi');

const ajv = new Ajv({ strict: false, validateFormats: false, allErrors: true });
ajv.addSchema(dokumen, 'openapi');

// /news/5 dicocokkan dengan /news/{id}
function cariPath(alamat) {
  const tanpaQuery = alamat.split('?')[0];
  return Object.keys(dokumen.paths).find((pola) =>
    new RegExp(`^${pola.replace('{id}', '[^/]+')}$`).test(tanpaQuery)
  );
}

function cocokkanKontrak(method, alamat, res) {
  const operasi = dokumen.paths[cariPath(alamat)]?.[method];
  const nama = `${method.toUpperCase()} ${alamat}`;
  if (!operasi) throw new Error(`${nama} tidak ada di dokumentasi OpenAPI`);

  let respons = operasi.responses[res.status];
  if (!respons) throw new Error(`${nama} membalas ${res.status}, tetapi status itu tidak ada di dokumentasi OpenAPI`);
  if (respons.$ref) respons = dokumen.components.responses[respons.$ref.split('/').pop()];

  // Rujukan seperti #/components/schemas/Berita dibaca dari dokumen utamanya.
  const teksSkema = JSON.stringify(respons.content['application/json'].schema).replaceAll('"#/', '"openapi#/');
  if (!ajv.validate(JSON.parse(teksSkema), res.body)) {
    throw new Error(`Respons ${nama} (${res.status}) tidak sesuai dokumentasi: ${ajv.errorsText()}`);
  }
}

module.exports = { cocokkanKontrak, dokumen };
