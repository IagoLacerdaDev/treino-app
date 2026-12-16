import { useId, useState } from 'react';
import type { Exercicio } from '../dados/schemas';
import { formatarNumeroBR, lerNumero } from '../dados/texto';

type Props = {
  exercicio: Exercicio;
  feito: boolean;
  cargaKg?: number;
  comCarga?: boolean;
  onFeito: (feito: boolean) => void;
  onCarga: (cargaKg: number | undefined) => void;
};

export function CartaoExercicio({
  exercicio,
  feito,
  cargaKg,
  comCarga = true,
  onFeito,
  onCarga,
}: Props) {
  const id = useId();
  const [texto, setTexto] = useState(cargaKg === undefined ? '' : formatarNumeroBR(cargaKg));

  return (
    <li
      data-testid="exercicio"
      className={`rounded-xl border p-3 transition-colors ${
        feito
          ? 'border-emerald-500 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/50'
          : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900'
      }`}
    >
      <div className="flex items-start gap-3">
        <input
          id={`${id}-feito`}
          type="checkbox"
          checked={feito}
          onChange={(e) => onFeito(e.target.checked)}
          aria-label={`Feito: ${exercicio.nome}`}
          className="mt-0.5 h-11 w-11 shrink-0 cursor-pointer accent-emerald-600"
        />
        <div className="min-w-0 flex-1">
          <label
            htmlFor={`${id}-feito`}
            className="block cursor-pointer font-semibold leading-snug"
          >
            {exercicio.nome}
          </label>
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
            {exercicio.seriesReps}
          </p>
          {exercicio.alternativa && (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Alternativa: {exercicio.alternativa}
            </p>
          )}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 pl-14">
        {comCarga && (
          <div className="flex items-center gap-2">
            <label htmlFor={`${id}-carga`} className="text-sm">
              Carga (kg)
            </label>
            <input
              id={`${id}-carga`}
              inputMode="decimal"
              autoComplete="off"
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                const n = lerNumero(e.target.value);
                if (n === undefined || !Number.isNaN(n)) onCarga(n);
              }}
              className="h-11 w-20 rounded-lg border border-zinc-300 bg-transparent px-2 text-center text-base dark:border-zinc-700"
            />
          </div>
        )}
        {exercicio.dicas && (
          <details className="w-full">
            <summary className="inline-flex min-h-11 min-w-11 cursor-pointer items-center pr-3 text-sm font-medium text-sky-700 dark:text-sky-400">
              Dicas
            </summary>
            <p className="pb-1 text-sm text-zinc-700 dark:text-zinc-300">{exercicio.dicas}</p>
          </details>
        )}
      </div>
    </li>
  );
}
