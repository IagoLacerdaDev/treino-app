import { useState } from 'react';
import { useExcecoes } from '../../armazenamento/progresso';
import { useDados } from '../../dados/contexto';
import { hojeISO, inicioSemana, somarDias } from '../../dados/datas';
import { formatarDataBR } from '../../dados/texto';
import { rotuloData } from '../../dominio/formato';
import { planoDoDia, rotuloCurto, semanaDoCiclo } from '../../dominio/plano';
import { EscolherTreino } from './EscolherTreino';

const SETA =
  'flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-zinc-300 px-3 text-sm font-semibold dark:border-zinc-700';

export function TelaSemana({ hoje = hojeISO() }: { hoje?: string }) {
  const dados = useDados();
  const [excecoes, definir] = useExcecoes();
  const [inicio, setInicio] = useState(() => inicioSemana(hoje));
  const [editando, setEditando] = useState<string | null>(null);
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(inicio, i));
  const curto = (iso: string) => formatarDataBR(iso).slice(0, 5);
  const ciclo = semanaDoCiclo(dados, inicio);

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Semana</h1>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          className={SETA}
          onClick={() => setInicio(somarDias(inicio, -7))}
          aria-label="Semana anterior"
        >
          ‹
        </button>
        <p className="text-center text-sm font-medium">
          {curto(dias[0]!)} a {curto(dias[6]!)}
          {ciclo && (
            <span className="block text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Semana {ciclo.numero} de {ciclo.total} do ciclo
            </span>
          )}
          {inicio !== inicioSemana(hoje) && (
            <button
              type="button"
              className="ml-2 min-h-11 underline"
              onClick={() => setInicio(inicioSemana(hoje))}
            >
              Esta semana
            </button>
          )}
        </p>
        <button
          type="button"
          className={SETA}
          onClick={() => setInicio(somarDias(inicio, 7))}
          aria-label="Próxima semana"
        >
          ›
        </button>
      </div>
      <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
        {dias.map((iso) => {
          const plano = planoDoDia(dados, iso, excecoes);
          const ehHoje = iso === hoje;
          return (
            <li key={iso}>
              <button
                type="button"
                data-testid={`dia-${iso}`}
                aria-current={ehHoje ? 'date' : undefined}
                onClick={() => setEditando(iso)}
                className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border px-4 py-2 text-left ${
                  ehHoje
                    ? 'border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/60'
                    : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900'
                }`}
              >
                <span>
                  <span className="block text-sm text-zinc-600 dark:text-zinc-400">
                    {rotuloData(iso)}
                    {ehHoje && (
                      <strong className="ml-1 text-emerald-700 dark:text-emerald-400">
                        · hoje
                      </strong>
                    )}
                  </span>
                  <span className="block font-semibold">
                    {plano.itens.map(rotuloCurto).join(' + ')}
                  </span>
                </span>
                {plano.origem === 'local' && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-900 dark:text-amber-100">
                    alterado
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Toque num dia para trocar o treino. A troca fica salva neste aparelho.
      </p>
      {editando && (
        <EscolherTreino
          iso={editando}
          alterado={planoDoDia(dados, editando, excecoes).origem === 'local'}
          onEscolher={(id) => {
            definir(editando, id);
            setEditando(null);
          }}
          onPadrao={() => {
            definir(editando, null);
            setEditando(null);
          }}
          onFechar={() => setEditando(null)}
        />
      )}
    </section>
  );
}
