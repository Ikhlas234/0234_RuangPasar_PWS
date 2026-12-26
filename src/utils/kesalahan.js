// Dilempar service saat permintaan tidak bisa dipenuhi, misalnya data tidak ditemukan.
// Penangan error mengubahnya menjadi respons JSON dengan status dan pesan yang sama.
class KesalahanApi extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

module.exports = { KesalahanApi };
