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

type Opcoes = {
  dir?: string;
  /** Devolve uma mensagem por problema. No build, qualquer problema faz o build falhar. */
  validar?: (brutos: Record<string, string>) => string[];
};

/**
 * Expõe os arquivos da pasta de dados como texto em `virtual:dados`. A pasta vem de
 * DATA_DIR; sem ela, é "data" no modo `dados` (`pnpm validar`) e "exemplo" nos outros.
 * No build, os dados são validados antes: dado com erro nunca chega a ser publicado.
 * No `pnpm dev`, o erro aparece na tela do app.
 */
export function pluginDados(opcoes: Opcoes = {}): Plugin {
  let dir = '';
  let ehBuild = false;
  return {
    name: 'treino-dados',
    configResolved(config) {
      const padrao = config.mode === 'dados' ? 'data' : 'exemplo';
      dir = path.resolve(config.root, opcoes.dir ?? process.env.DATA_DIR ?? padrao);
      ehBuild = config.command === 'build';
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
      const problemas = ehBuild && opcoes.validar ? opcoes.validar(brutos) : [];
      if (problemas.length > 0) {
        this.error(
          `Os dados em ${dir} têm ${problemas.length} problema(s). Corrija e rode de novo:\n` +
            problemas.map((p) => `  - ${p}`).join('\n'),
        );
      }
      return `export default ${JSON.stringify(brutos)};`;
    },
  };
}
