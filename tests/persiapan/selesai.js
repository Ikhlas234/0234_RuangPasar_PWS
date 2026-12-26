// Dijalankan sekali setelah semua test: mematikan database uji.
module.exports = async () => {
  const { db, server } = globalThis.databaseUji;
  await server.stop();
  await db.close();
};
