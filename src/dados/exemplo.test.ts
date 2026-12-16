/// <reference types="node" />
import { expect, test } from 'vitest';
import brutos, { midia } from 'virtual:dados';
import { carregarDados } from './carregar';
import { inicioSemana } from './datas';

const usandoExemplo = !process.env.DATA_DIR || process.env.DATA_DIR === 'exemplo';

test('os dados da pasta configurada (DATA_DIR) carregam sem erros', () => {
  const r = carregarDados(brutos, midia);
  if (!r.ok) throw new Error(JSON.stringify(r.erros, null, 2));
  expect(r.dados.fichas.length).toBeGreaterThan(0);
});

test.runIf(usandoExemplo)('os dados de exemplo cobrem fichas e várias semanas', () => {
  const r = carregarDados(brutos, midia);
  if (!r.ok) throw new Error('dados inválidos');
  expect(r.dados.fichas).toHaveLength(3);
  expect(r.dados.historico.length).toBeGreaterThanOrEqual(20);
  const semanas = new Set(r.dados.historico.map((h) => inicioSemana(h.data)));
  expect(semanas.size).toBeGreaterThanOrEqual(8);
});
