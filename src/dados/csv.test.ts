import { describe, expect, test } from 'vitest';
import { lerCsv } from './csv';

describe('lerCsv', () => {
  test('lê separador ponto e vírgula', () => {
    expect(lerCsv('a;b;c\n1;2;3')).toEqual([
      ['a', 'b', 'c'],
      ['1', '2', '3'],
    ]);
  });

  test('lê separador vírgula', () => {
    expect(lerCsv('a,b\n1,2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  test('detecta o separador pela primeira linha não vazia', () => {
    expect(lerCsv('\n\nnome;valor\nx;1,5')).toEqual([[], [], ['nome', 'valor'], ['x', '1,5']]);
  });

  test('remove o BOM', () => {
    expect(lerCsv('\uFEFFData;Atividade')).toEqual([['Data', 'Atividade']]);
  });

  test('aceita separador dentro de aspas e aspas escapadas', () => {
    expect(lerCsv('a;"b;c";"diz ""oi"""')).toEqual([['a', 'b;c', 'diz "oi"']]);
  });

  test('aceita quebra de linha dentro de aspas', () => {
    expect(lerCsv('a;"linha 1\nlinha 2"\nb;c')).toEqual([
      ['a', 'linha 1\nlinha 2'],
      ['b', 'c'],
    ]);
  });

  test('aceita CRLF e transforma linhas em branco em listas vazias', () => {
    expect(lerCsv('a;b\r\n\r\n;;\r\nc;d\r\n')).toEqual([['a', 'b'], [], [], ['c', 'd']]);
  });

  test('remove espaços nas pontas das células', () => {
    expect(lerCsv(' a ; b ')).toEqual([['a', 'b']]);
  });
});
