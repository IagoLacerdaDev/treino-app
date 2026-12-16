import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

export const ARQUIVOS_DADOS = [
  'fichas.csv',
  'historico.csv',
  'semana.json',
  'roteiros.json',
  'atividades.json',
] as const;

const VIRTUAL = 'virtual:dados';
const RESOLVIDO = '\0virtual:dados';

/** Lê UTF-8; se os bytes não forem UTF-8 válido, assume Windows-1252 (CSV do Excel). */
export function decodificar(buf: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder('windows-1252').decode(buf);
  }
}

/**
 * Expõe os arquivos da pasta de dados (DATA_DIR, padrão "exemplo") como texto em
 * `virtual:dados`. A análise e a validação acontecem no navegador.
 */
export function pluginDados(opcoes: { dir?: string } = {}): Plugin {
  let dir = '';
  return {
    name: 'treino-dados',
    configResolved(config) {
      dir = path.resolve(config.root, opcoes.dir ?? process.env.DATA_DIR ?? 'exemplo');
    },
    resolveId(id) {
      return id === VIRTUAL ? RESOLVIDO : undefined;
    },
    load(id) {
      if (id !== RESOLVIDO) return undefined;
      const brutos: Record<string, string> = {};
      for (const arquivo of ARQUIVOS_DADOS) {
        const caminho = path.join(dir, arquivo);
        if (!fs.existsSync(caminho)) {
          this.error(
            `Arquivo de dados não encontrado: ${caminho}. Confira a pasta indicada em DATA_DIR.`,
          );
        }
        this.addWatchFile(caminho);
        brutos[arquivo] = decodificar(fs.readFileSync(caminho));
      }
      return `export default ${JSON.stringify(brutos)};`;
    },
  };
}
