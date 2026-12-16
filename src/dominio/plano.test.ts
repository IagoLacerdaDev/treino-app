import { describe, expect, test } from 'vitest';
import { dadosTeste } from '../teste/dados';
import { planoDoDia, rotuloCurto, tituloItem } from './plano';

// 2026-12-14 é segunda; no exemplo: segunda = A, terça = futevolei, sexta 25/12 = descanso (exceção)
describe('planoDoDia', () => {
  test('usa o padrão da semana', () => {
    const p = planoDoDia(dadosTeste(), '2026-12-14', {});
    expect(p.origem).toBe('padrao');
    expect(p.itens).toHaveLength(1);
    expect(p.itens[0]).toMatchObject({ tipo: 'ficha', ficha: { id: 'A' } });
  });

  test('atividade com roteiro vira o roteiro', () => {
    const p = planoDoDia(dadosTeste(), '2026-12-15', {});
    expect(p.itens[0]).toMatchObject({ tipo: 'roteiro', roteiro: { id: 'aquecimento-futevolei' } });
  });

  test('atividade sem roteiro fica como atividade', () => {
    const p = planoDoDia(dadosTeste(), '2026-12-19', {});
    expect(p.itens[0]).toMatchObject({ tipo: 'atividade', atividade: { id: 'futebol' } });
    expect(rotuloCurto(p.itens[0]!)).toBe('Baba');
  });

  test('exceção do arquivo vence o padrão', () => {
    const p = planoDoDia(dadosTeste(), '2026-12-25', {});
    expect(p.origem).toBe('arquivo');
    expect(p.itens).toEqual([{ tipo: 'descanso' }]);
  });

  test('exceção local vence a do arquivo', () => {
    const p = planoDoDia(dadosTeste(), '2026-12-25', { '2026-12-25': 'C' });
    expect(p.origem).toBe('local');
    expect(tituloItem(p.itens[0]!)).toMatch(/^Ficha C/);
  });

  test('lista de duas referências vira dois itens', () => {
    const p = planoDoDia(dadosTeste(), '2026-12-14', { '2026-12-14': ['corrida', 'futevolei'] });
    expect(p.itens.map((i) => i.tipo)).toEqual(['atividade', 'roteiro']);
  });

  test('exceção local com id que não existe mais é ignorada', () => {
    const p = planoDoDia(dadosTeste(), '2026-12-14', { '2026-12-14': 'Z' });
    expect(p.origem).toBe('padrao');
  });
});
