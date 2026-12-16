import { chaveItem, type ProgressoDia } from '../armazenamento/progresso';
import type { Dados } from '../dados/carregar';
import type { RegistroHistorico } from '../dados/schemas';
import { formatarDataBR, formatarNumeroBR } from '../dados/texto';
import { exerciciosItem, nomeAtividade, tituloItem, type ItemPlano } from './plano';

export const COLUNAS_TREINOS = [
  'Data',
  'Atividade',
  'Detalhes',
  'Duração (min)',
  'Distância (km)',
  'Pace (min/km)',
  'Calorias',
  'FC média',
  'Álcool (doses)',
  'Peso (kg)',
  'Observações',
] as const;

function pace(duracaoMin?: number, distanciaKm?: number): string | undefined {
  if (!duracaoMin || !distanciaKm) return undefined;
  const total = Math.round((duracaoMin / distanciaKm) * 60);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function juntarObservacoes(...partes: Array<string | undefined>): string | undefined {
  const limpas = partes.map((p) => p?.trim()).filter((p): p is string => !!p);
  if (limpas.length === 0) return undefined;
  return limpas.map((p, i) => (i < limpas.length - 1 && !/[.!?]$/.test(p) ? `${p}.` : p)).join(' ');
}

/** Um registro por treino do dia, no formato da aba Treinos. */
export function montarRegistros(
  dados: Dados,
  iso: string,
  itens: ItemPlano[],
  p: ProgressoDia,
): RegistroHistorico[] {
  const alvoMedidas = Math.max(
    0,
    itens.findIndex((it) => it.tipo === 'roteiro' || it.tipo === 'atividade'),
  );
  return itens.map((item, i) => {
    const primeiro = i === 0;
    const exercicios = exerciciosItem(item);
    const feitos: string[] = [];
    const naoMarcados: string[] = [];
    for (const ex of exercicios) {
      const salvo = p.itens[chaveItem(item, ex.nome)];
      if (salvo?.feito) {
        feitos.push(
          salvo.cargaKg !== undefined
            ? `${ex.nome} ${formatarNumeroBR(salvo.cargaKg)} kg`
            : ex.nome,
        );
      } else {
        naoMarcados.push(ex.nome);
      }
    }
    let detalhes: string | undefined;
    if (item.tipo === 'descanso') detalhes = 'Sem treino';
    else if (exercicios.length > 0) {
      detalhes = feitos.length > 0 ? `${tituloItem(item)}: ${feitos.join(', ')}` : tituloItem(item);
    }
    const observacoes = juntarObservacoes(
      primeiro ? p.observacoes : undefined,
      naoMarcados.length > 0 && feitos.length > 0
        ? `Não marcados: ${naoMarcados.join(', ')}`
        : undefined,
    );
    const duracaoMin = i === alvoMedidas ? p.duracaoMin : undefined;
    const distanciaKm = i === alvoMedidas ? p.distanciaKm : undefined;
    const registro: RegistroHistorico = { data: iso, atividade: nomeAtividade(dados, item) };
    if (detalhes) registro.detalhes = detalhes;
    if (duracaoMin !== undefined) registro.duracaoMin = duracaoMin;
    if (distanciaKm !== undefined) registro.distanciaKm = distanciaKm;
    const ritmo = pace(duracaoMin, distanciaKm);
    if (ritmo) registro.paceMinKm = ritmo;
    if (primeiro && p.alcoolDoses !== undefined) registro.alcoolDoses = p.alcoolDoses;
    if (primeiro && p.pesoKg !== undefined) registro.pesoKg = p.pesoKg;
    if (observacoes) registro.observacoes = observacoes;
    return registro;
  });
}

const num = (n?: number) => (n === undefined ? '' : formatarNumeroBR(n));

function celulas(r: RegistroHistorico): string[] {
  return [
    formatarDataBR(r.data),
    r.atividade,
    r.detalhes ?? '',
    num(r.duracaoMin),
    num(r.distanciaKm),
    r.paceMinKm ?? '',
    num(r.calorias),
    num(r.fcMedia),
    num(r.alcoolDoses),
    num(r.pesoKg),
    r.observacoes ?? '',
  ];
}

/** Linhas para colar direto na aba Treinos (separadas por tabulação). */
export function paraTsv(regs: RegistroHistorico[]): string {
  return regs
    .map((r) =>
      celulas(r)
        .map((c) => c.replace(/[\t\r\n]+/g, ' '))
        .join('\t'),
    )
    .join('\n');
}

const aspas = (c: string) => (/[;"\r\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c);

/** CSV no formato da aba Treinos (Excel pt-BR: `;`, UTF-8 com BOM). */
export function paraCsv(regs: RegistroHistorico[]): string {
  const linhas = [COLUNAS_TREINOS.join(';'), ...regs.map((r) => celulas(r).map(aspas).join(';'))];
  return '\uFEFF' + linhas.join('\r\n') + '\r\n';
}

export function paraTexto(regs: RegistroHistorico[]): string {
  if (regs.length === 0) return '';
  const linhas = [`Treino de ${formatarDataBR(regs[0]!.data)}`];
  for (const r of regs) {
    linhas.push('', r.detalhes ? `${r.atividade}: ${r.detalhes}` : r.atividade);
    const medidas = [
      r.duracaoMin !== undefined && `${num(r.duracaoMin)} min`,
      r.distanciaKm !== undefined && `${num(r.distanciaKm)} km`,
      r.paceMinKm && `pace ${r.paceMinKm} min/km`,
    ].filter(Boolean);
    if (medidas.length > 0) linhas.push(medidas.join(' · '));
    if (r.observacoes) linhas.push(`Observações: ${r.observacoes}`);
  }
  const primeiro = regs[0]!;
  if (primeiro.pesoKg !== undefined || primeiro.alcoolDoses !== undefined) linhas.push('');
  if (primeiro.pesoKg !== undefined) linhas.push(`Peso: ${num(primeiro.pesoKg)} kg`);
  if (primeiro.alcoolDoses !== undefined)
    linhas.push(`Álcool: ${num(primeiro.alcoolDoses)} dose(s)`);
  return linhas.join('\n');
}
