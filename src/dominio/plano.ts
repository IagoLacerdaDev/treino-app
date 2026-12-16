import type { Dados } from '../dados/carregar';
import { diaSemanaDe } from '../dados/datas';
import {
  ATIVIDADE_FICHAS,
  DESCANSO,
  NOME_DESCANSO,
  type Atividade,
  type Exercicio,
  type Ficha,
  type RefTreino,
  type Roteiro,
} from '../dados/schemas';

export type ItemPlano =
  | { tipo: 'ficha'; ficha: Ficha }
  | { tipo: 'roteiro'; roteiro: Roteiro }
  | { tipo: 'atividade'; atividade: Atividade }
  | { tipo: 'descanso' };

export type OrigemPlano = 'padrao' | 'arquivo' | 'local';

const lista = (ref: RefTreino) => (Array.isArray(ref) ? ref : [ref]);

/** Converte um id (ficha, roteiro, atividade ou "descanso") em item do plano. */
export function resolverRef(dados: Dados, id: string): ItemPlano | null {
  if (id === DESCANSO) return { tipo: 'descanso' };
  const ficha = dados.fichas.find((f) => f.id === id);
  if (ficha) return { tipo: 'ficha', ficha };
  const roteiro = dados.roteiros.find((r) => r.id === id);
  if (roteiro) return { tipo: 'roteiro', roteiro };
  const atividade = dados.atividades.find((a) => a.id === id);
  if (atividade) {
    const doRoteiro = atividade.roteiro && dados.roteiros.find((r) => r.id === atividade.roteiro);
    return doRoteiro ? { tipo: 'roteiro', roteiro: doRoteiro } : { tipo: 'atividade', atividade };
  }
  return null;
}

function resolverTodos(dados: Dados, ref: RefTreino | undefined): ItemPlano[] | null {
  if (ref === undefined) return null;
  const itens = lista(ref).map((id) => resolverRef(dados, id));
  return itens.every((i) => i !== null) ? (itens as ItemPlano[]) : null;
}

/** Treino(s) de uma data: exceção da interface > exceção do arquivo > padrão da semana. */
export function planoDoDia(
  dados: Dados,
  iso: string,
  excecoesLocais: Record<string, RefTreino>,
): { ref: RefTreino; itens: ItemPlano[]; origem: OrigemPlano } {
  const local = excecoesLocais[iso];
  const itensLocal = resolverTodos(dados, local);
  if (local !== undefined && itensLocal) return { ref: local, itens: itensLocal, origem: 'local' };
  const arquivo = dados.semana.excecoes?.[iso];
  const itensArquivo = resolverTodos(dados, arquivo);
  if (arquivo !== undefined && itensArquivo) {
    return { ref: arquivo, itens: itensArquivo, origem: 'arquivo' };
  }
  const padrao = dados.semana.dias[diaSemanaDe(iso)];
  return { ref: padrao, itens: resolverTodos(dados, padrao) ?? [], origem: 'padrao' };
}

export function idItem(item: ItemPlano): string {
  switch (item.tipo) {
    case 'ficha':
      return `ficha:${item.ficha.id}`;
    case 'roteiro':
      return `roteiro:${item.roteiro.id}`;
    case 'atividade':
      return `atividade:${item.atividade.id}`;
    case 'descanso':
      return DESCANSO;
  }
}

export function tituloItem(item: ItemPlano): string {
  switch (item.tipo) {
    case 'ficha':
      return `Ficha ${item.ficha.id}: ${item.ficha.descricao}`;
    case 'roteiro':
      return item.roteiro.titulo;
    case 'atividade':
      return item.atividade.rotulo ?? item.atividade.nome;
    case 'descanso':
      return NOME_DESCANSO;
  }
}

/** Rótulo curto para a visão da semana. */
export function rotuloCurto(item: ItemPlano): string {
  switch (item.tipo) {
    case 'ficha':
      return `Ficha ${item.ficha.id}`;
    case 'roteiro':
      return item.roteiro.titulo.split(':')[0]!.trim();
    default:
      return tituloItem(item);
  }
}

export function exerciciosItem(item: ItemPlano): Exercicio[] {
  if (item.tipo === 'ficha') return item.ficha.exercicios;
  if (item.tipo === 'roteiro') return item.roteiro.exercicios;
  return [];
}

/** Nome da atividade como aparece na coluna Atividade da planilha. */
export function nomeAtividade(dados: Dados, item: ItemPlano): string {
  const porId = (id: string) => dados.atividades.find((a) => a.id === id)?.nome ?? id;
  switch (item.tipo) {
    case 'ficha':
      return porId(ATIVIDADE_FICHAS);
    case 'roteiro':
      return porId(item.roteiro.atividade);
    case 'atividade':
      return item.atividade.nome;
    case 'descanso':
      return NOME_DESCANSO;
  }
}
