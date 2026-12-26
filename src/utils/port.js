// Dipasang sebagai penangan error saat server dinyalakan. Penyebab yang paling sering adalah
// program yang sama masih berjalan di terminal lain, jadi dijelaskan dengan kalimat biasa.
function jelaskanGagalMenyala(nama, port) {
  return (err) => {
    if (err.code !== 'EADDRINUSE') throw err;
    console.error(`${nama} tidak dinyalakan karena port ${port} sudah dipakai program lain.`);
    console.error('Kemungkinan sudah berjalan di terminal lain. Pakai yang itu, atau matikan dulu dengan Ctrl + C.');
    process.exit(1);
  };
}

module.exports = { jelaskanGagalMenyala };
