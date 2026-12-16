import { chaveItem, type ProgressoDia } from '../armazenamento/progresso';
import type { Dados } from '../dados/carregar';
import { NOME_DESCANSO, type RegistroHistorico } from '../dados/schemas';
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

const algoMarcado = (item: ItemPlano, p: ProgressoDia) =>
  exerciciosItem(item).some((ex) => p.itens[chaveItem(item, ex.nome)]?.feito);

/**
 * Treinos do dia que não foram feitos: têm exercícios e nenhum está marcado. Um roteiro
 * (corrida, futevôlei...) com duração ou distância informada conta como feito.
 * Atividades sem exercícios (ex.: futebol) não têm como ser marcadas e contam como feitas.
 */
export function itensNaoFeitos(itens: ItemPlano[], p: ProgressoDia): ItemPlano[] {
  const comMedidas = p.duracaoMin !== undefined || p.distanciaKm !== undefined;
  return itens.filter(
    (item) =>
      exerciciosItem(item).length > 0 &&
      !algoMarcado(item, p) &&
      !(item.tipo === 'roteiro' && comMedidas),
  );
}

/**
 * Um registro por treino feito no dia, no formato da aba Treinos. Treino planejado e não
 * feito não vira registro (senão contaria como treino no histórico): fica anotado nas
 * observações e, se nada foi feito, o dia sai como descanso.
 */
export function montarRegistros(
  dados: Dados,
  iso: string,
  todos: ItemPlano[],
  p: ProgressoDia,
): RegistroHistorico[] {
  const naoFeitos = itensNaoFeitos(todos, p);
  const planejados = naoFeitos.map(tituloItem).join(' + ');
  const itens = todos.filter((item) => !naoFeitos.includes(item));
  if (itens.length === 0 && naoFeitos.length > 0) {
    const registro: RegistroHistorico = {
      data: iso,
      atividade: NOME_DESCANSO,
      detalhes: `Sem treino (planejado: ${planejados})`,
    };
    if (p.alcoolDoses !== undefined) registro.alcoolDoses = p.alcoolDoses;
    if (p.pesoKg !== undefined) registro.pesoKg = p.pesoKg;
    const obs = p.observacoes?.trim();
    if (obs) registro.observacoes = obs;
    return [registro];
  }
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
      const nome = salvo?.trocado && ex.alternativa ? ex.alternativa : ex.nome;
      if (salvo?.feito) {
        feitos.push(
          salvo.cargaKg !== undefined ? `${nome} ${formatarNumeroBR(salvo.cargaKg)} kg` : nome,
        );
      } else {
        naoMarcados.push(nome);
      }
    }
    let detalhes: string | undefined;
    if (item.tipo === 'descanso') detalhes = 'Sem treino';
    else if (exercicios.length > 0) {
      detalhes = feitos.length > 0 ? `${tituloItem(item)}: ${feitos.join(', ')}` : tituloItem(item);
    }
    const observacoes = juntarObservacoes(
      primeiro ? p.observacoes : undefined,
      primeiro && naoFeitos.length > 0 ? `Não feito: ${planejados}` : undefined,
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
