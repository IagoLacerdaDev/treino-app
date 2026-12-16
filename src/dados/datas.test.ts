import { describe, expect, test } from 'vitest';
import { diaSemanaDe, hojeISO, inicioSemana, somarDias } from './datas';

describe('datas', () => {
  test('hojeISO usa a data local, não UTC (22h30 em Brasília)', () => {
    expect(hojeISO(new Date('2026-12-16T01:30:00Z'))).toBe('2026-12-15');
  });
  test('diaSemanaDe', () => {
    expect(diaSemanaDe('2026-12-16')).toBe('quarta');
    expect(diaSemanaDe('2026-12-20')).toBe('domingo');
    expect(diaSemanaDe('2026-12-14')).toBe('segunda');
  });
  test('inicioSemana é a segunda-feira', () => {
    expect(inicioSemana('2026-12-20')).toBe('2026-12-14');
    expect(inicioSemana('2026-12-14')).toBe('2026-12-14');
  });
  test('somarDias atravessa mês e ano', () => {
    expect(somarDias('2026-12-30', 3)).toBe('2027-01-02');
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28');
  });
});
