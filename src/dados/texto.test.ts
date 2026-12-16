import { describe, expect, test } from 'vitest';
import { formatarDataBR, formatarNumeroBR, lerData, lerNumero } from './texto';

describe('lerData', () => {
  test.each([
    ['14/11/2026', '2026-11-14'],
    ['4/1/2026', '2026-01-04'],
    ['14/11/26', '2026-11-14'],
    ['2026-11-14', '2026-11-14'],
    ['2026-11-14 00:00:00', '2026-11-14'],
    ['2026-11-14 08:30', '2026-11-14'],
    ['46340', '2026-11-14'],
  ])('%s → %s', (entrada, esperado) => {
    expect(lerData(entrada)).toBe(esperado);
  });

  test.each(['31/02/2026', 'abc', '', '2026-13-01', '123'])('rejeita %j', (entrada) => {
    expect(lerData(entrada)).toBeNull();
  });
});

describe('lerNumero', () => {
  test('vazio é undefined', () => {
    expect(lerNumero('')).toBeUndefined();
    expect(lerNumero('   ')).toBeUndefined();
  });
  test.each([
    ['88,4', 88.4],
    ['88.4', 88.4],
    ['1.234,5', 1234.5],
    ['0', 0],
    ['-3,7', -3.7],
  ])('%s → %d', (entrada, esperado) => {
    expect(lerNumero(entrada)).toBe(esperado);
  });
  test('texto não numérico é NaN', () => {
    expect(lerNumero('x')).toBeNaN();
  });
});

describe('formatação', () => {
  test('formatarDataBR', () => {
    expect(formatarDataBR('2026-12-14')).toBe('14/12/2026');
  });
  test('formatarNumeroBR', () => {
    expect(formatarNumeroBR(88.4)).toBe('88,4');
    expect(formatarNumeroBR(40)).toBe('40');
    expect(formatarNumeroBR(2.25)).toBe('2,25');
  });
});
