import { ATALHOS_DESCANSO, formatarTempo, useCronometro } from '../dominio/cronometro';

export function Cronometro() {
  const { restanteS, ativo, terminou, iniciar, parar } = useCronometro();
  return (
    <section
      aria-label="Cronômetro de descanso"
      className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 lg:bottom-0 lg:left-56 border-t border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95"
    >
      <div className="mx-auto flex max-w-xl items-center gap-2 px-4 py-2 lg:max-w-3xl">
        <span
          role="timer"
          aria-live={terminou ? 'assertive' : 'off'}
          className={`min-w-16 text-2xl font-bold tabular-nums ${terminou ? 'text-emerald-700 dark:text-emerald-400' : ''}`}
        >
          {terminou ? 'Fim' : formatarTempo(restanteS)}
        </span>
        <div className="flex flex-1 justify-end gap-2">
          {ATALHOS_DESCANSO.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => iniciar(s)}
              aria-label={`Descansar ${s} segundos`}
              className="min-h-12 min-w-12 rounded-xl bg-zinc-200 px-3 text-base font-semibold active:bg-zinc-300 dark:bg-zinc-800 dark:active:bg-zinc-700"
            >
              {s}s
            </button>
          ))}
          {(ativo || terminou) && (
            <button
              type="button"
              onClick={parar}
              className="min-h-12 min-w-12 rounded-xl border border-zinc-300 px-3 text-sm font-semibold dark:border-zinc-700"
            >
              Parar
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
