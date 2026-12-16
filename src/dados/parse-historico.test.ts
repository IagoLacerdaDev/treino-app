import { describe, expect, test } from 'vitest';
import { parseHistorico } from './parse-historico';

const CAB =
  'Data;Atividade;Detalhes;Duração (min);Distância (km);Pace (min/km);Calorias;FC média;Álcool (doses);Peso (kg);Observações';
const RESUMO = [
  'Peso inicial (kg);99;;Peso atual (kg);88,4',
  'Treinos registrados;18',
  'Km corridos;12,5',
  'Calorias gastas (estimadas);820',
  '',
];

describe('parseHistorico', () => {
  test('ignora o resumo e lê a tabela a partir do cabeçalho', () => {
    const csv = [
      ...RESUMO,
      CAB,
      '14/11/2026;Futebol;Partida de sábado;;;;;;;;',
      '2026-11-17 00:00:00;Corrida;Trote;41;4,6;8:55;350;142;;;Joelho',
      '',
      '',
    ].join('\n');
    const { registros, erros } = parseHistorico(csv);
    expect(erros).toEqual([]);
    expect(registros).toEqual([
      { linha: 7, data: '2026-11-14', atividade: 'Futebol', detalhes: 'Partida de sábado' },
      {
        linha: 8,
        data: '2026-11-17',
        atividade: 'Corrida',
        detalhes: 'Trote',
        duracaoMin: 41,
        distanciaKm: 4.6,
        paceMinKm: '8:55',
        calorias: 350,
        fcMedia: 142,
        observacoes: 'Joelho',
      },
    ]);
  });

  test('álcool vazio é undefined e zero é zero; peso com vírgula', () => {
    const csv = [CAB, '19/11/2026;Musculação;;;;;;;0;;', '23/11/2026;Musculação;;;;;;;;88,4;'].join(
      '\n',
    );
    const { registros } = parseHistorico(csv);
    expect(registros[0]?.alcoolDoses).toBe(0);
    expect(registros[1]?.alcoolDoses).toBeUndefined();
    expect(registros[1]?.pesoKg).toBe(88.4);
  });

  test('aceita dois registros na mesma data', () => {
    const csv = [CAB, '14/12/2026;Corrida;;;2;;;;;;', '14/12/2026;Futevôlei;;;;;;;;;'].join('\n');
    expect(parseHistorico(csv).registros.map((r) => r.atividade)).toEqual(['Corrida', 'Futevôlei']);
  });

  test('aceita CSV com vírgula e colunas fora de ordem', () => {
    const csv = ['Atividade,Data,Peso (kg)', 'Corrida,01/12/2026,"90,5"'].join('\n');
    expect(parseHistorico(csv).registros[0]).toMatchObject({
      data: '2026-12-01',
      atividade: 'Corrida',
      pesoKg: 90.5,
    });
  });

  test('sem cabeçalho vira erro', () => {
    expect(parseHistorico('a;b\n1;2').erros).toEqual([
      expect.objectContaining({ arquivo: 'historico.csv' }),
    ]);
  });

  test('data inválida, atividade vazia e número inválido viram erro com linha e campo', () => {
    const csv = [CAB, '31/02/2026;Corrida', '01/12/2026;;', '02/12/2026;Corrida;;abc'].join('\n');
    const { erros, registros } = parseHistorico(csv);
    expect(registros).toEqual([]);
    expect(erros).toEqual([
      expect.objectContaining({ linha: 2, campo: 'Data' }),
      expect.objectContaining({ linha: 3, campo: 'Atividade' }),
      expect.objectContaining({ linha: 4, campo: 'Duração (min)' }),
    ]);
  });
});
