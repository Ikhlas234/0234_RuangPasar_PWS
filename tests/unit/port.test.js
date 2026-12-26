const { jelaskanGagalMenyala } = require('../../src/utils/port');

test('port yang sudah dipakai dijelaskan dengan kalimat biasa, lalu program berhenti', () => {
  const pesan = jest.spyOn(console, 'error').mockImplementation(() => {});
  const berhenti = jest.spyOn(process, 'exit').mockImplementation(() => {});
  jelaskanGagalMenyala('Gateway', 8080)(Object.assign(new Error(), { code: 'EADDRINUSE' }));
  expect(pesan.mock.calls.flat().join(' ')).toContain('port 8080 sudah dipakai');
  expect(berhenti).toHaveBeenCalledWith(1);
});

test('kegagalan lain tetap ditampilkan apa adanya', () => {
  const error = Object.assign(new Error('tidak diizinkan'), { code: 'EACCES' });
  expect(() => jelaskanGagalMenyala('Gateway', 80)(error)).toThrow(error);
});
