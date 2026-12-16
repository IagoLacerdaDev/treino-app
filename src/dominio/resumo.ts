import { chaveItem, type ProgressoDia } from '../armazenamento/progresso';
import type { Dados } from '../dados/carregar';
import { NOME_DESCANSO, type RegistroHistorico } from '../dados/schemas';
import { formatarDataBR, formatarNumeroBR } from '../dados/texto';
import { exerciciosItem, idItem, nomeAtividade, tituloItem, type ItemPlano } from './plano';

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

export type MedidasItem = { feito?: boolean; duracaoMin?: number; distanciaKm?: number };

/**
 * Medidas informadas para um treino do dia. As do formato antigo (do dia todo) valem
 * para o primeiro treino que não é ficha.
 */
export function medidasDoItem(itens: ItemPlano[], item: ItemPlano, p: ProgressoDia): MedidasItem {
  const salvas = p.medidas?.[idItem(item)];
  if (salvas) return salvas;
  const alvo = itens.find((it) => it.tipo === 'roteiro' || it.tipo === 'atividade') ?? itens[0];
  if (item !== alvo) return {};
  const antigas: MedidasItem = {};
  if (p.duracaoMin !== undefined) antigas.duracaoMin = p.duracaoMin;
  if (p.distanciaKm !== undefined) antigas.distanciaKm = p.distanciaKm;
  return antigas;
}

/**
 * Se o treino conta como feito: o "Fiz / Não fiz" informado vale primeiro; depois, ter
 * duração ou distância; depois, algum exercício marcado. Atividade sem exercícios (ex.:
 * futebol) e descanso contam como feitos até alguém dizer que não.
 */
export function itemFeito(itens: ItemPlano[], item: ItemPlano, p: ProgressoDia): boolean {
  const m = medidasDoItem(itens, item, p);
  if (m.feito !== undefined) return m.feito;
  if (m.duracaoMin !== undefined || m.distanciaKm !== undefined) return true;
  // formato antigo: medida do dia todo dava qualquer roteiro do dia como feito
  const antigas = p.duracaoMin !== undefined || p.distanciaKm !== undefined;
  if (!p.medidas?.[idItem(item)] && item.tipo === 'roteiro' && antigas) return true;
  return exerciciosItem(item).length > 0 ? algoMarcado(item, p) : true;
}

/** Treinos do dia que não foram feitos (ficam fora do registro). */
export function itensNaoFeitos(itens: ItemPlano[], p: ProgressoDia): ItemPlano[] {
  return itens.filter((item) => !itemFeito(itens, item, p));
}

function comMedidas(registro: RegistroHistorico, m: MedidasItem): RegistroHistorico {
  if (m.duracaoMin !== undefined) registro.duracaoMin = m.duracaoMin;
  if (m.distanciaKm !== undefined) registro.distanciaKm = m.distanciaKm;
  const ritmo = pace(m.duracaoMin, m.distanciaKm);
  if (ritmo) registro.paceMinKm = ritmo;
  return registro;
}

/**
 * Um registro por treino feito no dia (e por atividade extra), no formato da aba Treinos.
 * Treino planejado e não feito não vira registro (senão contaria como treino no
 * histórico): fica anotado nas observações e, se nada foi feito, o dia sai como descanso.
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
  const extras = (p.extras ?? []).flatMap((e) => {
    const atividade = dados.atividades.find((a) => a.id === e.atividade);
    return atividade ? [{ ...e, nome: atividade.nome }] : [];
  });
  const obs = p.observacoes?.trim() || undefined;
  if (itens.length === 0 && extras.length === 0 && naoFeitos.length > 0) {
    const registro: RegistroHistorico = {
      data: iso,
      atividade: NOME_DESCANSO,
      detalhes: `Sem treino (planejado: ${planejados})`,
    };
    if (p.alcoolDoses !== undefined) registro.alcoolDoses = p.alcoolDoses;
    if (p.pesoKg !== undefined) registro.pesoKg = p.pesoKg;
    if (obs) registro.observacoes = obs;
    return [registro];
  }

  const regs: Array<{ registro: RegistroHistorico; obsPropria?: string }> = itens.map((item) => {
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
    const registro: RegistroHistorico = { data: iso, atividade: nomeAtividade(dados, item) };
    if (item.tipo === 'descanso') registro.detalhes = 'Sem treino';
    else if (exercicios.length > 0) {
      registro.detalhes =
        feitos.length > 0 ? `${tituloItem(item)}: ${feitos.join(', ')}` : tituloItem(item);
    }
    comMedidas(registro, medidasDoItem(todos, item, p));
    return {
      registro,
      obsPropria:
        naoMarcados.length > 0 && feitos.length > 0
          ? `Não marcados: ${naoMarcados.join(', ')}`
          : undefined,
    };
  });
  for (const e of extras) {
    regs.push({ registro: comMedidas({ data: iso, atividade: e.nome }, e) });
  }

  return regs.map(({ registro, obsPropria }, i) => {
    const primeiro = i === 0;
    if (primeiro && p.alcoolDoses !== undefined) registro.alcoolDoses = p.alcoolDoses;
    if (primeiro && p.pesoKg !== undefined) registro.pesoKg = p.pesoKg;
    const observacoes = juntarObservacoes(
      primeiro ? obs : undefined,
      primeiro && naoFeitos.length > 0 ? `Não feito: ${planejados}` : undefined,
      obsPropria,
    );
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

/** Pedido pronto para colar numa conversa com um assistente (ex.: Claude), que edita o arquivo. */
export function paraAssistente(regs: RegistroHistorico[]): string {
  const linhas = regs.map((r) => celulas(r).map(aspas).join(';')).join('\n');
  return [
    'Adicione estas linhas ao final do meu histórico de treinos (arquivo data/historico.csv, colunas separadas por ";"):',
    '',
    linhas,
    '',
    'Resumo do dia:',
    paraTexto(regs),
  ].join('\n');
}
