import { describe, expect, test } from 'vitest';
import { decodificar } from './vite-plugin-dados';

describe('decodificar', () => {
  test('converte Windows-1252 (Excel) para texto correto', () => {
    // "Exercício" em Windows-1252: í = 0xED
    const bytes = new Uint8Array([0x45, 0x78, 0x65, 0x72, 0x63, 0xed, 0x63, 0x69, 0x6f]);
    expect(decodificar(bytes)).toBe('Exercício');
  });

  test('mantém UTF-8 (com BOM) como está', () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('Séries')]);
    expect(decodificar(bytes).replace(/^\uFEFF/, '')).toBe('Séries');
  });
});
