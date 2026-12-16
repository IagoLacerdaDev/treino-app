import { useEffect, useRef } from 'react';
import { useDados } from '../../dados/contexto';
import { DESCANSO } from '../../dados/schemas';
import { rotuloData } from '../../dominio/formato';

type Props = {
  iso: string;
  alterado: boolean;
  onEscolher: (id: string) => void;
  onPadrao: () => void;
  onFechar: () => void;
};

const BOTAO =
  'flex min-h-12 w-full items-center rounded-xl border border-zinc-200 px-3 text-left font-medium active:bg-zinc-100 dark:border-zinc-800 dark:active:bg-zinc-800';

export function EscolherTreino({ iso, alterado, onEscolher, onPadrao, onFechar }: Props) {
  const dados = useDados();
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => titulo.current?.focus(), []);
  const roteirosDeAtividade = new Set(dados.atividades.map((a) => a.roteiro));
  const grupos: Array<{ nome: string; opcoes: Array<{ id: string; rotulo: string }> }> = [
    {
      nome: 'Fichas',
      opcoes: dados.fichas.map((f) => ({ id: f.id, rotulo: `Ficha ${f.id}: ${f.descricao}` })),
    },
    {
      nome: 'Roteiros',
      opcoes: dados.roteiros
        .filter((r) => !roteirosDeAtividade.has(r.id))
        .map((r) => ({ id: r.id, rotulo: r.titulo })),
    },
    {
      nome: 'Atividades',
      opcoes: dados.atividades.map((a) => ({ id: a.id, rotulo: a.rotulo ?? a.nome })),
    },
  ];

  return (
    <div className="fixed inset-0 z-20 flex items-end bg-black/40" onClick={onFechar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="escolher-titulo"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onFechar()}
        className="mx-auto max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] dark:bg-zinc-900"
      >
        <h2
          id="escolher-titulo"
          ref={titulo}
          tabIndex={-1}
          className="text-lg font-bold outline-none"
        >
          Treino de {rotuloData(iso)}
        </h2>
        {grupos
          .filter((g) => g.opcoes.length > 0)
          .map((g) => (
            <section key={g.nome} className="mt-4">
              <h3 className="mb-2 text-sm font-semibold text-zinc-600 dark:text-zinc-400">
                {g.nome}
              </h3>
              <ul className="space-y-2">
                {g.opcoes.map((o) => (
                  <li key={o.id}>
                    <button type="button" className={BOTAO} onClick={() => onEscolher(o.id)}>
                      {o.rotulo}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        <section className="mt-4 space-y-2">
          <button type="button" className={BOTAO} onClick={() => onEscolher(DESCANSO)}>
            Descanso
          </button>
          {alterado && (
            <button
              type="button"
              onClick={onPadrao}
              className="flex min-h-12 w-full items-center justify-center rounded-xl bg-zinc-200 font-semibold dark:bg-zinc-800"
            >
              Voltar ao padrão
            </button>
          )}
          <button
            type="button"
            onClick={onFechar}
            className="flex min-h-12 w-full items-center justify-center rounded-xl font-semibold text-zinc-600 dark:text-zinc-400"
          >
            Cancelar
          </button>
        </section>
      </div>
    </div>
  );
}
