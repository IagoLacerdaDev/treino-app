import { act, renderHook } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { planoDoDia } from '../dominio/plano';
import { dadosTeste } from '../teste/dados';
import { chaveDia, chaveItem, contarProgresso, useExcecoes, useProgresso } from './progresso';

describe('progresso do dia', () => {
  test('grava e relê do localStorage', () => {
    const { result, unmount } = renderHook(() => useProgresso('2026-12-14'));
    act(() =>
      result.current[1]((p) => ({
        ...p,
        itens: { 'ficha:A::Leg press': { feito: true, cargaKg: 40 } },
      })),
    );
    unmount();
    const { result: depois } = renderHook(() => useProgresso('2026-12-14'));
    expect(depois.current[0].itens['ficha:A::Leg press']).toEqual({ feito: true, cargaKg: 40 });
    expect(localStorage.getItem(chaveDia('2026-12-14'))).toContain('Leg press');
  });

  test('JSON corrompido vira progresso vazio', () => {
    localStorage.setItem(chaveDia('2026-12-14'), '{quebrado');
    const { result } = renderHook(() => useProgresso('2026-12-14'));
    expect(result.current[0]).toEqual({ itens: {} });
  });

  test('exercício que não existe mais não conta no progresso', () => {
    const { itens } = planoDoDia(dadosTeste(), '2026-12-14', {});
    const ficha = itens[0]!;
    const progresso = {
      itens: {
        [chaveItem(ficha, 'Leg press')]: { feito: true },
        [chaveItem(ficha, 'Exercício removido')]: { feito: true },
      },
    };
    expect(contarProgresso(itens, progresso)).toEqual({ feitos: 1, total: 7 });
  });
});

describe('exceções', () => {
  test('define e remove a exceção de um dia', () => {
    const { result } = renderHook(() => useExcecoes());
    act(() => result.current[1]('2026-12-15', 'C'));
    expect(result.current[0]).toEqual({ '2026-12-15': 'C' });
    act(() => result.current[1]('2026-12-15', null));
    expect(result.current[0]).toEqual({});
  });
});
