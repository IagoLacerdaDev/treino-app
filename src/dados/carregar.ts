import type { z } from 'zod';
import { normalizar, type ErroDados, type NomeArquivo } from './erros';
import { parseFichas } from './parse-fichas';
import { parseHistorico } from './parse-historico';
import {
  ATIVIDADE_FICHAS,
  DESCANSO,
  NOME_DESCANSO,
  atividadeSchema,
  roteiroSchema,
  semanaSchema,
  type Atividade,
  type Ficha,
  type RefTreino,
  type RegistroHistorico,
  type Roteiro,
  type Semana,
} from './schemas';

export type Brutos = Record<NomeArquivo, string>;

/** Imagens da pasta imagens/ dos dados: arquivo -> URL publicada, e crédito por arquivo. */
export type Midia = { urls: Record<string, string>; creditos: Record<string, string> };
const SEM_MIDIA: Midia = { urls: {}, creditos: {} };

export type Dados = {
  fichas: Ficha[];
  roteiros: Roteiro[];
  atividades: Atividade[];
  semana: Semana;
  historico: RegistroHistorico[];
  midia: Midia;
};

export type ResultadoCarga = { ok: true; dados: Dados } | { ok: false; erros: ErroDados[] };

function lerJson<T>(
  arquivo: NomeArquivo,
  texto: string,
  schema: z.ZodType<T>,
  erros: ErroDados[],
): T | null {
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto.replace(/^\uFEFF/, ''));
  } catch (e) {
    erros.push({ arquivo, mensagem: `JSON inválido: ${(e as Error).message}` });
    return null;
  }
  const r = schema.safeParse(bruto);
  if (!r.success) {
    for (const issue of r.error.issues) {
      erros.push({ arquivo, campo: issue.path.join('.') || undefined, mensagem: issue.message });
    }
    return null;
  }
  return r.data;
}

const lista = (ref: RefTreino) => (Array.isArray(ref) ? ref : [ref]);

export function carregarDados(brutos: Brutos, midia: Midia = SEM_MIDIA): ResultadoCarga {
  const erros: ErroDados[] = [];
  const { fichas, erros: errosFichas } = parseFichas(brutos['fichas.csv']);
  const { registros, erros: errosHist } = parseHistorico(brutos['historico.csv']);
  erros.push(...errosFichas, ...errosHist);
  const atividades = lerJson(
    'atividades.json',
    brutos['atividades.json'],
    atividadeSchema.array(),
    erros,
  );
  const roteiros = lerJson('roteiros.json', brutos['roteiros.json'], roteiroSchema.array(), erros);
  const semana = lerJson('semana.json', brutos['semana.json'], semanaSchema, erros);
  if (!atividades || !roteiros || !semana || erros.length > 0) {
    return { ok: false, erros };
  }

  // ids únicos entre fichas, roteiros e atividades
  const vistos = new Map<string, NomeArquivo>();
  const registrar = (id: string, arquivo: NomeArquivo, campo: string) => {
    if (id === DESCANSO) {
      erros.push({ arquivo, campo, mensagem: `"${DESCANSO}" é reservado para dias sem treino.` });
    } else if (vistos.has(id)) {
      erros.push({ arquivo, campo, mensagem: `O id "${id}" já é usado em ${vistos.get(id)}.` });
    } else {
      vistos.set(id, arquivo);
    }
  };
  fichas.forEach((f) => registrar(f.id, 'fichas.csv', `Ficha ${f.id}`));
  roteiros.forEach((r, i) => registrar(r.id, 'roteiros.json', `${i}.id`));
  atividades.forEach((a, i) => registrar(a.id, 'atividades.json', `${i}.id`));

  const idsAtividade = new Set(atividades.map((a) => a.id));
  const idsRoteiro = new Set(roteiros.map((r) => r.id));
  if (!idsAtividade.has(ATIVIDADE_FICHAS)) {
    erros.push({
      arquivo: 'atividades.json',
      mensagem: `Falta a atividade "${ATIVIDADE_FICHAS}", usada para registrar as fichas.`,
    });
  }
  atividades.forEach((a, i) => {
    if (a.roteiro && !idsRoteiro.has(a.roteiro)) {
      erros.push({
        arquivo: 'atividades.json',
        campo: `${i}.roteiro`,
        mensagem: `Roteiro "${a.roteiro}" não existe.`,
      });
    }
  });
  roteiros.forEach((r, i) => {
    const nomes = r.exercicios.map((e) => e.nome);
    const repetido = nomes.find((n, j) => nomes.indexOf(n) !== j);
    if (repetido) {
      erros.push({
        arquivo: 'roteiros.json',
        campo: `${i}.exercicios`,
        mensagem: `"${repetido}" aparece duas vezes no roteiro ${r.id}.`,
      });
    }
    if (!idsAtividade.has(r.atividade)) {
      erros.push({
        arquivo: 'roteiros.json',
        campo: `${i}.atividade`,
        mensagem: `Atividade "${r.atividade}" não existe.`,
      });
    }
  });

  const faltando = (imagens: string[] = []) => imagens.filter((a) => !(a in midia.urls));
  for (const f of fichas) {
    for (const ex of f.exercicios) {
      for (const a of faltando(ex.imagens)) {
        erros.push({
          arquivo: 'fichas.csv',
          campo: 'Imagem',
          mensagem: `Ficha ${f.id}, "${ex.nome}": a imagem "${a}" não está na pasta imagens.`,
        });
      }
    }
  }
  roteiros.forEach((r, i) =>
    r.exercicios.forEach((ex, j) => {
      for (const a of faltando(ex.imagens)) {
        erros.push({
          arquivo: 'roteiros.json',
          campo: `${i}.exercicios.${j}.imagens`,
          mensagem: `A imagem "${a}" não está na pasta imagens.`,
        });
      }
    }),
  );

  const conferirRef = (ref: RefTreino, campo: string) => {
    for (const id of lista(ref)) {
      if (id !== DESCANSO && !vistos.has(id)) {
        erros.push({
          arquivo: 'semana.json',
          campo,
          mensagem: `"${id}" não é uma ficha, roteiro, atividade nem "${DESCANSO}".`,
        });
      }
    }
  };
  for (const [dia, ref] of Object.entries(semana.dias)) conferirRef(ref, `dias.${dia}`);
  for (const [data, ref] of Object.entries(semana.excecoes ?? {}))
    conferirRef(ref, `excecoes.${data}`);
  semana.ciclo?.semanas.forEach((s, i) => {
    for (const [dia, ref] of Object.entries(s)) {
      if (ref !== undefined) conferirRef(ref, `ciclo.semanas.${i}.${dia}`);
    }
  });

  const nomeOficial = new Map(
    [...atividades.map((a) => a.nome), NOME_DESCANSO].map((n) => [normalizar(n), n]),
  );
  for (const r of registros) {
    const oficial = nomeOficial.get(normalizar(r.atividade));
    if (oficial) {
      r.atividade = oficial;
    } else {
      erros.push({
        arquivo: 'historico.csv',
        linha: r.linha,
        campo: 'Atividade',
        mensagem: `"${r.atividade}" não está em atividades.json.`,
      });
    }
  }

  if (erros.length > 0) return { ok: false, erros };
  return {
    ok: true,
    dados: { fichas, roteiros, atividades, semana, historico: registros, midia },
  };
}
