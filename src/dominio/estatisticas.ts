import { inicioSemana, somarDias } from '../dados/datas';
import { normalizar } from '../dados/erros';
import { NOME_DESCANSO, type RegistroHistorico } from '../dados/schemas';

const arred = (n: number) => Math.round(n * 100) / 100;
const ehTreino = (r: RegistroHistorico) => normalizar(r.atividade) !== normalizar(NOME_DESCANSO);
const ordenar = (rs: RegistroHistorico[]) => [...rs].sort((a, b) => a.data.localeCompare(b.data));

export type Resumo = {
  pesoInicial?: number;
  pesoAtual?: number;
  variacao?: number;
  treinos: number;
  km: number;
};

export function resumo(registros: RegistroHistorico[]): Resumo {
  const pesos = serieDePeso(registros);
  const inicial = pesos[0]?.peso;
  const atual = pesos.at(-1)?.peso;
  return {
    ...(inicial !== undefined && { pesoInicial: inicial }),
    ...(atual !== undefined && { pesoAtual: atual }),
    ...(inicial !== undefined && atual !== undefined && { variacao: arred(atual - inicial) }),
    treinos: registros.filter(ehTreino).length,
    km: arred(registros.reduce((s, r) => s + (r.distanciaKm ?? 0), 0)),
  };
}

export type Semana = {
  /** ISO da segunda-feira */
  semana: string;
  porAtividade: Record<string, number>;
  km: number;
  /** null quando nenhum registro da semana informou álcool */
  doses: number | null;
  peso?: number;
};

/** Agrega por semana (segunda a domingo), sem buracos entre a primeira e a última. */
export function porSemana(registros: RegistroHistorico[]): Semana[] {
  const ordenados = ordenar(registros);
  if (ordenados.length === 0) return [];
  const mapa = new Map<string, Semana>();
  const ultima = inicioSemana(ordenados.at(-1)!.data);
  for (let s = inicioSemana(ordenados[0]!.data); s <= ultima; s = somarDias(s, 7)) {
    mapa.set(s, { semana: s, porAtividade: {}, km: 0, doses: null });
  }
  for (const r of ordenados) {
    const s = mapa.get(inicioSemana(r.data))!;
    if (ehTreino(r)) s.porAtividade[r.atividade] = (s.porAtividade[r.atividade] ?? 0) + 1;
    s.km = arred(s.km + (r.distanciaKm ?? 0));
    if (r.alcoolDoses !== undefined) s.doses = (s.doses ?? 0) + r.alcoolDoses;
    if (r.pesoKg !== undefined) s.peso = r.pesoKg;
  }
  return [...mapa.values()];
}

export function serieDePeso(registros: RegistroHistorico[]): Array<{ data: string; peso: number }> {
  return ordenar(registros)
    .filter((r) => r.pesoKg !== undefined)
    .map((r) => ({ data: r.data, peso: r.pesoKg! }));
}
