import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ResolvedConfig } from 'vite';
import { describe, expect, test } from 'vitest';
import { carregarDados } from './src/dados/carregar';
import { inicioSemana, somarDias } from './src/dados/datas';
import { validarBrutos } from './src/dados/validar';
import { idItem, planoDoDia } from './src/dominio/plano';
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
  fs.mkdirSync(path.join(dir, 'imagens'));
  for (const arq of fs.readdirSync(path.resolve('exemplo', 'imagens')))
    fs.copyFileSync(path.resolve('exemplo', 'imagens', arq), path.join(dir, 'imagens', arq));
  alterar?.(dir);
  return dir;
}

/** Executa os ganchos do plugin como o Vite faria num `vite build` (ou `dev`). */
function carregar(dir: string, command: 'build' | 'serve' = 'build') {
  const plugin = pluginDados({ dir, validar: validarBrutos }) as unknown as {
    configResolved: (c: ResolvedConfig) => void;
    load: (this: unknown, id: string) => string | undefined;
  };
  plugin.configResolved({
    root: process.cwd(),
    base: '/',
    mode: 'production',
    command,
  } as ResolvedConfig);
  const emitidos: { type: string; fileName: string }[] = [];
  const contexto = {
    error(msg: string): never {
      throw new Error(msg);
    },
    addWatchFile() {},
    emitFile(arquivo: { type: string; fileName: string }) {
      emitidos.push({ type: arquivo.type, fileName: arquivo.fileName });
      return arquivo.fileName;
    },
  };
  const codigo = plugin.load.call(contexto, '\0virtual:dados') ?? '';
  const midia = /^export const midia = (.*);$/m.exec(codigo)?.[1];
  return { codigo, emitidos, midia: midia ? JSON.parse(midia) : undefined };
}

const comDataInvalida = (dir: string) => {
  const arq = path.join(dir, 'historico.csv');
  const linhas = fs.readFileSync(arq, 'utf8').split('\n');
  linhas[6] = linhas[6]!.replace(/^[^;]+/, '31/02/2026');
  fs.writeFileSync(arq, linhas.join('\n'));
};

describe('build com validação dos dados', () => {
  test('dados válidos: o build passa', () => {
    expect(carregar(pastaDados()).codigo).toMatch(/^export default /);
  });

  test('dado inválido: o build falha e diz arquivo, linha e campo', () => {
    expect(() => carregar(pastaDados(comDataInvalida))).toThrow(
      /historico\.csv, linha 7, campo “Data”: Data inválida: "31\/02\/2026"/,
    );
  });

  test('no dev o erro não trava o servidor: aparece na tela do app', () => {
    expect(carregar(pastaDados(comDataInvalida), 'serve').codigo).toMatch(/^export default /);
  });
});

describe('imagens dos exercícios', () => {
  test('publica as imagens da pasta e exporta URL e crédito de cada uma', () => {
    const { midia, emitidos } = carregar(pastaDados());
    expect(midia.urls['leg-press-1.svg']).toBe('/imagens/leg-press-1.svg');
    expect(midia.creditos['leg-press-1.svg']).toMatch(/Everkinetic/);
    expect(midia.urls).not.toHaveProperty(['creditos.json']);
    expect(emitidos).toContainEqual({ type: 'asset', fileName: 'imagens/leg-press-1.svg' });
  });

  test('ficha citando imagem que não existe: o build falha', () => {
    const errada = (dir: string) => {
      const arq = path.join(dir, 'fichas.csv');
      fs.writeFileSync(
        arq,
        fs.readFileSync(arq, 'utf8').replace('leg-press-1.svg', 'leg-pres-1.svg'),
      );
    };
    expect(() => carregar(pastaDados(errada))).toThrow(
      /a imagem "leg-pres-1\.svg" não está na pasta imagens/,
    );
  });

  test('creditos.json quebrado: erro diz o arquivo', () => {
    const quebrado = (dir: string) =>
      fs.writeFileSync(path.join(dir, 'imagens', 'creditos.json'), '{ "a": ');
    expect(() => carregar(pastaDados(quebrado), 'serve')).toThrow(/imagens[\\/]creditos\.json/);
  });

  test('sem a pasta imagens, não há imagens', () => {
    const semPasta = (dir: string) => fs.rmSync(path.join(dir, 'imagens'), { recursive: true });
    expect(carregar(pastaDados(semPasta), 'serve').midia).toEqual({ urls: {}, creditos: {} });
  });
});

describe('modelo de emagrecimento (modelos/emagrecimento)', () => {
  function modelo() {
    const { codigo, midia } = carregar(path.resolve('modelos', 'emagrecimento'));
    const brutos = JSON.parse(/^export default (.*);$/m.exec(codigo)![1]!);
    const r = carregarDados(brutos, midia);
    if (!r.ok) throw new Error(JSON.stringify(r.erros));
    return r.dados;
  }

  test('é válido, começa sem histórico e tem rodízio de 4 semanas', () => {
    const dados = modelo();
    expect(dados.historico).toEqual([]);
    expect(dados.semana.ciclo?.semanas).toHaveLength(4);
  });

  test('toda semana tem musculação, corrida (ou outro cardio) e um descanso, e as semanas variam', () => {
    const dados = modelo();
    const inicio = dados.semana.ciclo!.inicio;
    const semanas = [0, 1, 2, 3].map((s) =>
      Array.from(
        { length: 7 },
        (_, d) => planoDoDia(dados, somarDias(inicioSemana(inicio), s * 7 + d), {}).itens,
      ).flat(),
    );
    for (const itens of semanas) {
      expect(itens.filter((i) => i.tipo === 'ficha').length).toBeGreaterThanOrEqual(2);
      expect(itens.some((i) => i.tipo === 'roteiro' && i.roteiro.atividade === 'corrida')).toBe(
        true,
      );
      expect(itens.filter((i) => i.tipo === 'descanso')).toHaveLength(1);
    }
    const assinatura = semanas.map((itens) => itens.map(idItem).join(','));
    expect(new Set(assinatura).size).toBe(4);
  });

  test('a corrida de cada roteiro pode virar outro esporte (tem alternativa)', () => {
    for (const r of modelo().roteiros.filter((r) => r.atividade === 'corrida')) {
      expect(
        r.exercicios.some((ex) => ex.alternativa),
        r.id,
      ).toBe(true);
    }
  });
});
