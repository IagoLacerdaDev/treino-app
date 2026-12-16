import { describe, expect, test } from 'vitest';
import { parseFichas } from './parse-fichas';

const CAB = 'Exercício;Séries x repetições;Alternativa;Dicas de execução';

describe('parseFichas', () => {
  test('lê duas fichas separadas por linha em branco', () => {
    const csv = [
      'Ficha A (segunda): pernas e core;;;',
      CAB,
      'Leg press;2 x 12;Agachamento no smith;Descer até 90 graus',
      'Prancha;3 x 45 s;;',
      ';;;',
      'Ficha B (quarta): costas;;;',
      CAB,
      'Remada;3 x 10;Remada com halteres;Costas retas',
    ].join('\n');
    const { fichas, erros } = parseFichas(csv);
    expect(erros).toEqual([]);
    expect(fichas).toEqual([
      {
        id: 'A',
        diaSugerido: 'segunda',
        descricao: 'pernas e core',
        exercicios: [
          {
            nome: 'Leg press',
            seriesReps: '2 x 12',
            alternativa: 'Agachamento no smith',
            dicas: 'Descer até 90 graus',
          },
          { nome: 'Prancha', seriesReps: '3 x 45 s' },
        ],
      },
      {
        id: 'B',
        diaSugerido: 'quarta',
        descricao: 'costas',
        exercicios: [
          {
            nome: 'Remada',
            seriesReps: '3 x 10',
            alternativa: 'Remada com halteres',
            dicas: 'Costas retas',
          },
        ],
      },
    ]);
  });

  test('aceita título sem dia e várias linhas em branco seguidas', () => {
    const csv = ['', '', 'Ficha C: peito', CAB, 'Supino;3 x 10;;', '', '', ''].join('\r\n');
    const { fichas, erros } = parseFichas(csv);
    expect(erros).toEqual([]);
    expect(fichas).toHaveLength(1);
    expect(fichas[0]).toMatchObject({ id: 'C', descricao: 'peito' });
    expect(fichas[0]?.diaSugerido).toBeUndefined();
  });

  test('aceita fichas sem linha em branco entre elas', () => {
    const csv = ['Ficha A: x', CAB, 'A1;1 x 1', 'Ficha B: y', CAB, 'B1;1 x 1'].join('\n');
    expect(parseFichas(csv).fichas.map((f) => f.id)).toEqual(['A', 'B']);
  });

  test('exercício sem séries vira erro com a linha', () => {
    const csv = ['Ficha A: x', CAB, 'Leg press;;;'].join('\n');
    const { erros } = parseFichas(csv);
    expect(erros).toContainEqual(
      expect.objectContaining({ arquivo: 'fichas.csv', linha: 3, campo: 'Séries x repetições' }),
    );
  });

  test('título sem cabeçalho na linha seguinte vira erro', () => {
    const csv = ['Ficha A: x', 'Leg press;2 x 12'].join('\n');
    expect(parseFichas(csv).erros).toContainEqual(
      expect.objectContaining({ arquivo: 'fichas.csv', linha: 2 }),
    );
  });

  test('ficha sem exercícios e id repetido viram erro', () => {
    const csv = [
      'Ficha A: x',
      CAB,
      '',
      'Ficha B: y',
      CAB,
      'B1;1 x 1',
      '',
      'Ficha B: z',
      CAB,
      'B2;1 x 1',
    ].join('\n');
    const { erros } = parseFichas(csv);
    expect(erros.map((e) => e.linha)).toEqual([1, 8]);
  });

  test('exercício com nome repetido na mesma ficha vira erro', () => {
    const csv = ['Ficha A: x', CAB, 'Esteira;10 min', 'Leg press;2 x 12', 'Esteira;10 min'].join(
      '\n',
    );
    expect(parseFichas(csv).erros).toEqual([
      expect.objectContaining({ arquivo: 'fichas.csv', linha: 5, campo: 'Exercício' }),
    ]);
  });

  test('linha fora de ficha vira erro', () => {
    expect(parseFichas('Leg press;2 x 12').erros).toHaveLength(1);
  });
  test('coluna Imagem: um ou mais arquivos separados por vírgula', () => {
    const csv = [
      'Ficha A: pernas;;;;',
      'Exercício;Séries x repetições;Alternativa;Dicas de execução;Imagem',
      'Leg press;2 x 12;;;leg-press-1.svg, leg-press-2.svg',
      'Prancha;3 x 45 s;;;',
      'Equilíbrio;3 x 30 s;;;meu-video.gif',
    ].join('\n');
    const { fichas, erros } = parseFichas(csv);
    expect(erros).toEqual([]);
    expect(fichas[0]!.exercicios).toEqual([
      { nome: 'Leg press', seriesReps: '2 x 12', imagens: ['leg-press-1.svg', 'leg-press-2.svg'] },
      { nome: 'Prancha', seriesReps: '3 x 45 s' },
      { nome: 'Equilíbrio', seriesReps: '3 x 30 s', imagens: ['meu-video.gif'] },
    ]);
  });
});
