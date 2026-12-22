// Bentuk respons JSON yang sama untuk semua endpoint:
// { success, message, data, meta?, errors? }
function sukses(res, status, message, data = null, meta) {
  const body = { success: true, message, data };
  if (meta) body.meta = meta;
  return res.status(status).json(body);
}

function gagal(res, status, message, errors) {
  const body = { success: false, message, data: null };
  if (errors) body.errors = errors;
  return res.status(status).json(body);
}

// Express 4 tidak menangkap error dari fungsi async, jadi diteruskan ke penangan error.
function tangani(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = { sukses, gagal, tangani };
