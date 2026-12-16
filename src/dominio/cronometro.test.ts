import { describe, expect, test } from 'vitest';
import { formatarTempo, restante } from './cronometro';

describe('restante', () => {
  test('sem cronômetro é zero', () => {
    expect(restante(null, 1000)).toBe(0);
  });
  test('arredonda para cima', () => {
    expect(restante(10_200, 0)).toBe(11);
  });
  test('passado é zero', () => {
    expect(restante(5_000, 9_000)).toBe(0);
  });
});

test('formatarTempo', () => {
  expect(formatarTempo(75)).toBe('1:15');
  expect(formatarTempo(9)).toBe('0:09');
});
