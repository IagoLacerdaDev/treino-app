import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

type Midia = { urls: Record<string, string>; creditos: Record<string, string> };

export const ARQUIVOS_DADOS = [
  'fichas.csv',
  'historico.csv',
  'semana.json',
  'roteiros.json',
  'atividades.json',
] as const;

const PASTA_IMAGENS = 'imagens';
const CREDITOS = 'creditos.json';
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

const TIPOS: Record<string, string> = {
  '.gif': 'image/gif',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

type Opcoes = {
  dir?: string;
  /** Devolve uma mensagem por problema. No build, qualquer problema faz o build falhar. */
  validar?: (brutos: Record<string, string>, midia: Midia) => string[];
};

/** Arquivos de imagem da pasta imagens/ (sem o creditos.json). */
function listarImagens(dir: string): string[] {
  const pasta = path.join(dir, PASTA_IMAGENS);
  if (!fs.existsSync(pasta)) return [];
  return fs
    .readdirSync(pasta, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name !== CREDITOS && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
}

/**
 * Expõe os arquivos da pasta de dados como texto em `virtual:dados`. A pasta vem de
 * DATA_DIR; sem ela, é "data" no modo `dados` (`pnpm validar`) e "exemplo" nos outros.
 * No build, os dados são validados antes: dado com erro nunca chega a ser publicado.
 * No `pnpm dev`, o erro aparece na tela do app.
 *
 * As imagens da subpasta `imagens/` (GIF, JPG, PNG, SVG, WebP) são publicadas em
 * `imagens/<arquivo>` e exportadas em `midia`, com o crédito de `imagens/creditos.json`.
 */
export function pluginDados(opcoes: Opcoes = {}): Plugin {
  let dir = '';
  let base = '/';
  let ehBuild = false;
  return {
    name: 'treino-dados',
    configResolved(config) {
      const padrao = config.mode === 'dados' ? 'data' : 'exemplo';
      dir = path.resolve(config.root, opcoes.dir ?? process.env.DATA_DIR ?? padrao);
      base = config.base;
      ehBuild = config.command === 'build';
    },
    configureServer(server) {
      // no dev, serve as imagens direto da pasta de dados
      server.middlewares.use((req, res, next) => {
        const prefixo = `${base}${PASTA_IMAGENS}/`;
        const url = (req.url ?? '').split('?')[0]!;
        if (!url.startsWith(prefixo)) return next();
        const nome = decodeURIComponent(url.slice(prefixo.length));
        if (!listarImagens(dir).includes(nome)) return next();
        res.setHeader(
          'Content-Type',
          TIPOS[path.extname(nome).toLowerCase()] ?? 'application/octet-stream',
        );
        res.end(fs.readFileSync(path.join(dir, PASTA_IMAGENS, nome)));
      });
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
      const midia: Midia = { urls: {}, creditos: {} };
      for (const nome of listarImagens(dir)) {
        const caminho = path.join(dir, PASTA_IMAGENS, nome);
        this.addWatchFile(caminho);
        midia.urls[nome] = `${base}${PASTA_IMAGENS}/${encodeURIComponent(nome)}`;
        if (ehBuild) {
          this.emitFile({
            type: 'asset',
            fileName: `${PASTA_IMAGENS}/${nome}`,
            source: fs.readFileSync(caminho),
          });
        }
      }
      const arquivoCreditos = path.join(dir, PASTA_IMAGENS, CREDITOS);
      if (fs.existsSync(arquivoCreditos)) {
        this.addWatchFile(arquivoCreditos);
        try {
          midia.creditos = JSON.parse(
            decodificar(fs.readFileSync(arquivoCreditos)).replace(/^\uFEFF/, ''),
          );
        } catch (e) {
          this.error(`${arquivoCreditos} não é um JSON válido: ${(e as Error).message}`);
        }
      }
      const problemas = ehBuild && opcoes.validar ? opcoes.validar(brutos, midia) : [];
      if (problemas.length > 0) {
        this.error(
          `Os dados em ${dir} têm ${problemas.length} problema(s). Corrija e rode de novo:\n` +
            problemas.map((p) => `  - ${p}`).join('\n'),
        );
      }
      return `export default ${JSON.stringify(brutos)};\nexport const midia = ${JSON.stringify(midia)};`;
    },
  };
}
