import { DIAS_SEMANA, type DiaSemana } from './schemas';

const pad = (n: number) => String(n).padStart(2, '0');

function partes(iso: string): [number, number, number] {
  const [a, m, d] = iso.split('-').map(Number);
  return [a!, m!, d!];
}

/** Data de hoje no fuso local do aparelho (nunca UTC). */
export function hojeISO(agora: Date = new Date()): string {
  return `${agora.getFullYear()}-${pad(agora.getMonth() + 1)}-${pad(agora.getDate())}`;
}

export function somarDias(iso: string, n: number): string {
  const [a, m, d] = partes(iso);
  const dt = new Date(Date.UTC(a, m - 1, d + n));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

export function diaSemanaDe(iso: string): DiaSemana {
  const [a, m, d] = partes(iso);
  const domingoZero = new Date(Date.UTC(a, m - 1, d)).getUTCDay();
  return DIAS_SEMANA[(domingoZero + 6) % 7]!;
}

/** Segunda-feira da semana da data. */
export function inicioSemana(iso: string): string {
  return somarDias(iso, -DIAS_SEMANA.indexOf(diaSemanaDe(iso)));
}
