import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ResolvedConfig } from 'vite';
import { describe, expect, test } from 'vitest';
import { validarBrutos } from './src/dados/validar';
import { ARQUIVOS_DADOS, decodificar, pluginDados } from './vite-plugin-dados';

describe('decodificar', () => {
  test('converte Windows-1252 (Excel) para texto correto', () => {
    // "Exercício" em Windows-1252: í = 0xED
    const bytes = new Uint8Array([0x45, 0x78, 0x65, 0x72, 0x63, 0xed, 0x63, 0x69, 0x6f]);
    expect(decodificar(bytes)).toBe('Exercício');
  });

  test('mantém UTF-8 (com BOM) como está', () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('Séries')]);
    expect(decodificar(bytes).replace(/^\uFEFF/, '')).toBe('Séries');
  });
});

/** Cópia de exemplo/ que pode ser alterada antes do teste. */
function pastaDados(alterar?: (dir: string) => void) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'treino-dados-'));
  // cópia arquivo a arquivo: fs.cpSync derruba o Node 22 no Windows com acento no caminho
  for (const arq of ARQUIVOS_DADOS)
    fs.copyFileSync(path.resolve('exemplo', arq), path.join(dir, arq));
  alterar?.(dir);
  return dir;
}

/** Executa os ganchos do plugin como o Vite faria num `vite build` (ou `dev`). */
function carregar(dir: string, command: 'build' | 'serve' = 'build') {
  const plugin = pluginDados({ dir, validar: validarBrutos }) as unknown as {
    configResolved: (c: ResolvedConfig) => void;
    load: (this: unknown, id: string) => string | undefined;
  };
  plugin.configResolved({ root: process.cwd(), mode: 'production', command } as ResolvedConfig);
  const contexto = {
    error(msg: string): never {
      throw new Error(msg);
    },
    addWatchFile() {},
  };
  return plugin.load.call(contexto, '\0virtual:dados');
}

const comDataInvalida = (dir: string) => {
  const arq = path.join(dir, 'historico.csv');
  const linhas = fs.readFileSync(arq, 'utf8').split('\n');
  linhas[6] = linhas[6]!.replace(/^[^;]+/, '31/02/2026');
  fs.writeFileSync(arq, linhas.join('\n'));
};

describe('build com validação dos dados', () => {
  test('dados válidos: o build passa', () => {
    expect(carregar(pastaDados())).toMatch(/^export default /);
  });

  test('dado inválido: o build falha e diz arquivo, linha e campo', () => {
    expect(() => carregar(pastaDados(comDataInvalida))).toThrow(
      /historico\.csv, linha 7, campo “Data”: Data inválida: "31\/02\/2026"/,
    );
  });

  test('no dev o erro não trava o servidor: aparece na tela do app', () => {
    expect(carregar(pastaDados(comDataInvalida), 'serve')).toMatch(/^export default /);
  });
});
