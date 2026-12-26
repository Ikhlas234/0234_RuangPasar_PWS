// Claude API diganti tiruan, jadi test tidak memakai internet dan tidak memakai saldo.
const mockCreate = jest.fn();
jest.mock('@anthropic-ai/sdk', () => {
  class Anthropic { messages = { create: mockCreate }; }
  Anthropic.AnthropicError = class extends Error {};
  return Anthropic;
});
const Anthropic = require('@anthropic-ai/sdk');
const { tanyaAlya, GagalAlya } = require('../../src/utils/alya');

const jawab = (...teks) => ({ stop_reason: 'end_turn', content: teks.map((text) => ({ type: 'text', text })) });

describe('tanyaAlya', () => {
  test('mengembalikan teks jawaban Claude', async () => {
    mockCreate.mockResolvedValue(jawab('Indeks saham adalah ', 'ukuran pasar. '));
    const hasil = await tanyaAlya({ mode: 'TANYA', user_prompt: 'Apa itu indeks saham?' });
    expect(hasil).toBe('Indeks saham adalah \nukuran pasar.');
  });

  test('konten yang dirujuk dikirim di dalam tag <konten>', async () => {
    mockCreate.mockResolvedValue(jawab('Ringkasan'));
    const konten = { title: 'Judul A', category: 'EDUKASI', summary: 'Ringkas A', content: 'Isi A' };
    await tanyaAlya({ mode: 'RINGKAS', user_prompt: 'Ringkas ini', konten });
    const [{ system, messages }] = mockCreate.mock.lastCall;
    expect(system).toContain('Tugas: ringkas konten');
    expect(messages[0].content).toMatch(/<konten>[\s\S]*Isi A[\s\S]*<\/konten>[\s\S]*Ringkas ini/);
  });

  test.each([
    ['Claude menolak menjawab', { stop_reason: 'refusal', content: [] }],
    ['jawaban kosong', jawab('  ')],
  ])('%s menjadi GagalAlya', async (_, respons) => {
    mockCreate.mockResolvedValue(respons);
    await expect(tanyaAlya({ mode: 'TANYA', user_prompt: 'Halo Alya' })).rejects.toThrow(GagalAlya);
  });

  test('gangguan dari Claude API menjadi GagalAlya', async () => {
    mockCreate.mockRejectedValue(new Anthropic.AnthropicError('waktu habis'));
    await expect(tanyaAlya({ mode: 'TANYA', user_prompt: 'Halo Alya' })).rejects.toThrow(GagalAlya);
  });

  test('kesalahan di kode sendiri tidak disamarkan sebagai gangguan Alya', async () => {
    mockCreate.mockRejectedValue(new TypeError('salah ketik'));
    await expect(tanyaAlya({ mode: 'TANYA', user_prompt: 'Halo Alya' })).rejects.toThrow(TypeError);
  });
});
