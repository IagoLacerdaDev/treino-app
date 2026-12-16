import { expect, test } from 'vitest';
import brutos from 'virtual:dados';
import { carregarDados } from './carregar';
import { inicioSemana } from './datas';

test('os dados de exemplo carregam sem erros', () => {
  const r = carregarDados(brutos);
  if (!r.ok) throw new Error(JSON.stringify(r.erros, null, 2));
  expect(r.dados.fichas).toHaveLength(3);
  expect(r.dados.historico.length).toBeGreaterThanOrEqual(20);
  const semanas = new Set(r.dados.historico.map((h) => inicioSemana(h.data)));
  expect(semanas.size).toBeGreaterThanOrEqual(8);
});
