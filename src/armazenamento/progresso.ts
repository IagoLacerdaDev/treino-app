import { z } from 'zod';
import { refTreinoSchema, type RefTreino } from '../dados/schemas';
import { exerciciosItem, idItem, type ItemPlano } from '../dominio/plano';
import { useArmazenado } from './local';

const numero = z.number().finite().optional();

export const progressoSchema = z.object({
  itens: z.record(
    z.string(),
    // trocado: o exercício foi feito na versão "alternativa"
    z.object({ feito: z.boolean(), cargaKg: numero, trocado: z.boolean().optional() }),
  ),
  pesoKg: numero,
  alcoolDoses: numero,
  observacoes: z.string().optional(),
  duracaoMin: numero,
  distanciaKm: numero,
});
export type ProgressoDia = z.infer<typeof progressoSchema>;

const PROGRESSO_VAZIO: ProgressoDia = { itens: {} };

export const chaveDia = (iso: string) => `treino:v1:dia:${iso}`;
export const chaveItem = (item: ItemPlano, nomeExercicio: string) =>
  `${idItem(item)}::${nomeExercicio}`;

/** Conta só os exercícios que existem hoje nas fichas/roteiros do dia. */
export function contarProgresso(
  itens: ItemPlano[],
  p: ProgressoDia,
): { feitos: number; total: number } {
  let feitos = 0;
  let total = 0;
  for (const item of itens) {
    for (const ex of exerciciosItem(item)) {
      total++;
      if (p.itens[chaveItem(item, ex.nome)]?.feito) feitos++;
    }
  }
  return { feitos, total };
}

export function useProgresso(iso: string) {
  return useArmazenado(chaveDia(iso), progressoSchema, PROGRESSO_VAZIO);
}

const CHAVE_EXCECOES = 'treino:v1:excecoes';
const excecoesSchema = z.record(z.string(), refTreinoSchema);
const SEM_EXCECOES: Record<string, RefTreino> = {};

export function useExcecoes(): [
  Record<string, RefTreino>,
  (iso: string, ref: RefTreino | null) => void,
] {
  const [excecoes, atualizar] = useArmazenado(CHAVE_EXCECOES, excecoesSchema, SEM_EXCECOES);
  const definir = (iso: string, ref: RefTreino | null) =>
    atualizar((atual) => {
      const novo = { ...atual };
      if (ref === null) delete novo[iso];
      else novo[iso] = ref;
      return novo;
    });
  return [excecoes, definir];
}
