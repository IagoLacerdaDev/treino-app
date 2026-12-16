import { z } from 'zod';
import { pt } from 'zod/locales';

z.config(pt());

export const DIAS_SEMANA = [
  'segunda',
  'terca',
  'quarta',
  'quinta',
  'sexta',
  'sabado',
  'domingo',
] as const;
export type DiaSemana = (typeof DIAS_SEMANA)[number];

/** Id reservado para dias sem treino. */
export const DESCANSO = 'descanso';
export const NOME_DESCANSO = 'Descanso';
/** Atividade com que as fichas são registradas no histórico. */
export const ATIVIDADE_FICHAS = 'musculacao';

const texto = z.string().trim().min(1);
const opcional = z.string().trim().min(1).optional();
const dataISO = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'use o formato AAAA-MM-DD');

export const exercicioSchema = z.object({
  nome: texto,
  seriesReps: texto,
  alternativa: opcional,
  dicas: opcional,
  /** Arquivos da pasta imagens/ (dados). Dois ou mais se alternam como animação. */
  imagens: z.array(texto).min(1).optional(),
});

export const fichaSchema = z.object({
  id: texto,
  diaSugerido: opcional,
  descricao: texto,
  exercicios: z.array(exercicioSchema).min(1),
});

export const roteiroSchema = z.object({
  id: texto,
  titulo: texto,
  atividade: texto,
  descricao: opcional,
  exercicios: z.array(exercicioSchema).min(1),
});

export const atividadeSchema = z.object({
  id: texto,
  nome: texto,
  rotulo: opcional,
  roteiro: opcional,
});

export const refTreinoSchema = z.union([texto, z.array(texto).min(1)]);

export const semanaSchema = z.object({
  dias: z.object(
    Object.fromEntries(DIAS_SEMANA.map((d) => [d, refTreinoSchema])) as Record<
      DiaSemana,
      typeof refTreinoSchema
    >,
  ),
  excecoes: z.record(dataISO, refTreinoSchema).optional(),
  /**
   * Rodízio de semanas: a partir da semana de `inicio`, a semana 1 usa as trocas de
   * semanas[0], a 2 as de semanas[1]... e depois recomeça. Dia sem troca usa `dias`.
   */
  ciclo: z
    .object({
      inicio: dataISO,
      semanas: z.array(z.partialRecord(z.enum(DIAS_SEMANA), refTreinoSchema)).min(1),
    })
    .optional(),
});

export const registroSchema = z.object({
  linha: z.number().int().optional(),
  data: dataISO,
  atividade: texto,
  detalhes: opcional,
  duracaoMin: z.number().optional(),
  distanciaKm: z.number().optional(),
  paceMinKm: opcional,
  calorias: z.number().optional(),
  fcMedia: z.number().optional(),
  alcoolDoses: z.number().optional(),
  pesoKg: z.number().optional(),
  observacoes: opcional,
});

export type Exercicio = z.infer<typeof exercicioSchema>;
export type Ficha = z.infer<typeof fichaSchema>;
export type Roteiro = z.infer<typeof roteiroSchema>;
export type Atividade = z.infer<typeof atividadeSchema>;
export type RefTreino = z.infer<typeof refTreinoSchema>;
export type Semana = z.infer<typeof semanaSchema>;
export type RegistroHistorico = z.infer<typeof registroSchema>;
