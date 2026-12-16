import { describe, expect, test } from 'vitest';
import type { RegistroHistorico } from '../dados/schemas';
import { porSemana, resumo, serieDePeso } from './estatisticas';

const r = (
  data: string,
  atividade: string,
  extra: Partial<RegistroHistorico> = {},
): RegistroHistorico => ({
  data,
  atividade,
  ...extra,
});

const REGISTROS = [
  r('2026-11-30', 'Musculação', { pesoKg: 97 }),
  r('2026-12-01', 'Corrida', { distanciaKm: 4.3 }),
  r('2026-12-01', 'Futevôlei'),
  r('2026-12-05', 'Futebol', { alcoolDoses: 0 }),
  r('2026-12-06', 'Descanso', { pesoKg: 93.5 }),
  // semana de 07/12 sem nenhum registro
  r('2026-12-15', 'Corrida', { distanciaKm: 2 }),
  r('2026-12-16', 'Musculação', { alcoolDoses: 3, pesoKg: 92.8 }),
];

describe('resumo', () => {
  test('peso inicial, atual, variação, treinos sem descanso e km', () => {
    expect(resumo(REGISTROS)).toEqual({
      pesoInicial: 97,
      pesoAtual: 92.8,
      variacao: -4.2,
      treinos: 6,
      km: 6.3,
    });
  });
  test('sem registros', () => {
    expect(resumo([])).toEqual({ treinos: 0, km: 0 });
  });
});

describe('porSemana', () => {
  const semanas = porSemana(REGISTROS);
  test('semanas contínuas, inclusive sem registro', () => {
    expect(semanas.map((s) => s.semana)).toEqual(['2026-11-30', '2026-12-07', '2026-12-14']);
  });
  test('conta treinos por atividade (dois no mesmo dia contam dois) e ignora descanso', () => {
    expect(semanas[0]!.porAtividade).toEqual({
      Musculação: 1,
      Corrida: 1,
      Futevôlei: 1,
      Futebol: 1,
    });
    expect(semanas[1]!.porAtividade).toEqual({});
  });
  test('doses: zero informado é 0 e semana sem informação é null', () => {
    expect(semanas[0]!.doses).toBe(0);
    expect(semanas[1]!.doses).toBeNull();
    expect(semanas[2]!.doses).toBe(3);
  });
  test('km e último peso da semana', () => {
    expect(semanas[0]!.km).toBeCloseTo(4.3);
    expect(semanas[0]!.peso).toBe(93.5);
    expect(semanas[1]!.peso).toBeUndefined();
  });
});

test('serieDePeso em ordem de data', () => {
  expect(serieDePeso([...REGISTROS].reverse())).toEqual([
    { data: '2026-11-30', peso: 97 },
    { data: '2026-12-06', peso: 93.5 },
    { data: '2026-12-16', peso: 92.8 },
  ]);
});
