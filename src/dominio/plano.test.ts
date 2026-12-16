import { describe, expect, test } from 'vitest';
import { dadosTeste } from '../teste/dados';
import { planoDoDia, rotuloCurto, semanaDoCiclo, tituloItem } from './plano';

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

  describe('ciclo de semanas', () => {
    // ciclo começando na semana de 14/12/2026 (segunda): semana 1 = quinta corrida, semana 2 = quinta futevôlei
    function comCiclo() {
      const dados = dadosTeste();
      dados.semana.ciclo = {
        inicio: '2026-12-16',
        semanas: [{ quinta: 'corrida' }, { quinta: 'futevolei', segunda: 'descanso' }],
      };
      return dados;
    }

    test('cada semana usa a sua troca e o resto vem dos dias padrão', () => {
      const dados = comCiclo();
      expect(planoDoDia(dados, '2026-12-17', {}).itens[0]).toMatchObject({
        atividade: { id: 'corrida' },
      });
      expect(planoDoDia(dados, '2026-12-14', {}).itens[0]).toMatchObject({ ficha: { id: 'A' } });
      expect(planoDoDia(dados, '2026-12-24', {}).itens[0]).toMatchObject({
        roteiro: { id: 'aquecimento-futevolei' },
      });
      expect(planoDoDia(dados, '2026-12-21', {}).itens).toEqual([{ tipo: 'descanso' }]);
    });

    test('depois da última semana o ciclo recomeça (e também antes do início)', () => {
      const dados = comCiclo();
      expect(semanaDoCiclo(dados, '2026-12-31')).toEqual({ numero: 1, total: 2 });
      expect(semanaDoCiclo(dados, '2027-01-07')).toEqual({ numero: 2, total: 2 });
      expect(semanaDoCiclo(dados, '2026-12-10')).toEqual({ numero: 2, total: 2 });
      expect(planoDoDia(dados, '2026-12-31', {}).itens[0]).toMatchObject({
        atividade: { id: 'corrida' },
      });
    });

    test('exceção do arquivo continua vencendo o ciclo', () => {
      const dados = comCiclo();
      dados.semana.excecoes = { '2026-12-17': 'descanso' };
      expect(planoDoDia(dados, '2026-12-17', {}).origem).toBe('arquivo');
    });

    test('sem ciclo não há número de semana', () => {
      expect(semanaDoCiclo(dadosTeste(), '2026-12-17')).toBeNull();
    });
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
