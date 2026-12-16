import { useDados } from '../../dados/contexto';
import type { RegistroHistorico } from '../../dados/schemas';
import { formatarDataBR, formatarNumeroBR } from '../../dados/texto';
import { resumo } from '../../dominio/estatisticas';
import { Graficos } from './Graficos';

const kg = (n?: number) => (n === undefined ? '—' : `${formatarNumeroBR(n)} kg`);

function Indicador({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
      <dt className="text-xs text-zinc-600 dark:text-zinc-400">{rotulo}</dt>
      <dd className="text-lg font-bold tabular-nums">{valor}</dd>
    </div>
  );
}

function metricas(r: RegistroHistorico): string {
  const partes: string[] = [];
  if (r.duracaoMin !== undefined) partes.push(`${formatarNumeroBR(r.duracaoMin)} min`);
  if (r.distanciaKm !== undefined) partes.push(`${formatarNumeroBR(r.distanciaKm)} km`);
  if (r.paceMinKm) partes.push(`pace ${r.paceMinKm}`);
  if (r.calorias !== undefined) partes.push(`${formatarNumeroBR(r.calorias)} kcal`);
  if (r.fcMedia !== undefined) partes.push(`FC ${formatarNumeroBR(r.fcMedia)}`);
  if (r.pesoKg !== undefined) partes.push(`peso ${formatarNumeroBR(r.pesoKg)} kg`);
  if (r.alcoolDoses !== undefined) partes.push(`${formatarNumeroBR(r.alcoolDoses)} dose(s)`);
  return partes.join(' · ');
}

export function TelaHistorico() {
  const { historico } = useDados();
  const r = resumo(historico);
  const lista = [...historico].sort(
    (a, b) => b.data.localeCompare(a.data) || (b.linha ?? 0) - (a.linha ?? 0),
  );
  const variacao =
    r.variacao === undefined
      ? '—'
      : `${r.variacao > 0 ? '+' : ''}${formatarNumeroBR(r.variacao)} kg`;

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Histórico</h1>
      {historico.length === 0 ? (
        <p>Nenhum registro ainda. Os registros vêm do arquivo historico.csv.</p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            <Indicador rotulo="Peso inicial" valor={kg(r.pesoInicial)} />
            <Indicador rotulo="Peso atual" valor={kg(r.pesoAtual)} />
            <Indicador rotulo="Variação" valor={variacao} />
            <Indicador rotulo="Treinos" valor={String(r.treinos)} />
            <Indicador rotulo="Km corridos" valor={formatarNumeroBR(r.km)} />
          </dl>
          <Graficos />
          <h2 className="pt-2 text-lg font-bold">Registros</h2>
          <ol className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
            {lista.map((h, i) => (
              <li
                key={`${h.data}-${h.linha ?? i}`}
                className="rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <p className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{h.atividade}</span>
                  <span
                    data-testid="registro-data"
                    className="text-sm tabular-nums text-zinc-600 dark:text-zinc-400"
                  >
                    {formatarDataBR(h.data)}
                  </span>
                </p>
                {h.detalhes && <p className="text-sm">{h.detalhes}</p>}
                {metricas(h) && (
                  <p className="text-sm text-zinc-700 dark:text-zinc-300">{metricas(h)}</p>
                )}
                {h.observacoes && (
                  <p className="text-sm italic text-zinc-600 dark:text-zinc-400">{h.observacoes}</p>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
