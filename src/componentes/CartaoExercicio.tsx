import { useId, useState } from 'react';
import type { Exercicio } from '../dados/schemas';
import { formatarNumeroBR, lerNumero } from '../dados/texto';
import { ComoFazer } from './ComoFazer';

type Props = {
  exercicio: Exercicio;
  feito: boolean;
  cargaKg?: number;
  comCarga?: boolean;
  /** Feito na versão "alternativa" do exercício. */
  trocado?: boolean;
  onTrocar?: (trocado: boolean) => void;
  onFeito: (feito: boolean) => void;
  onCarga: (cargaKg: number | undefined) => void;
};

export function CartaoExercicio({
  exercicio,
  feito,
  cargaKg,
  comCarga = true,
  trocado = false,
  onTrocar,
  onFeito,
  onCarga,
}: Props) {
  const id = useId();
  const alternativa = exercicio.alternativa;
  const emUso = trocado && alternativa ? alternativa : undefined;
  // na troca, a ilustração e as dicas são do original: o "Como fazer" busca só a alternativa
  const exibido: Exercicio = emUso ? { nome: emUso, seriesReps: exercicio.seriesReps } : exercicio;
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
          aria-label={`Feito: ${exibido.nome}`}
          className="mt-0.5 h-11 w-11 shrink-0 cursor-pointer accent-emerald-600"
        />
        <div className="min-w-0 flex-1">
          <label
            htmlFor={`${id}-feito`}
            className="block cursor-pointer font-semibold leading-snug"
          >
            {exibido.nome}
          </label>
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
            {exercicio.seriesReps}
          </p>
          {alternativa && (
            <div className="flex flex-wrap items-center gap-x-2 text-sm text-zinc-600 dark:text-zinc-400">
              <span>
                {emUso ? `No lugar de: ${exercicio.nome}` : `Alternativa: ${alternativa}`}
              </span>
              {onTrocar && (
                <button
                  type="button"
                  onClick={() => onTrocar(!trocado)}
                  className="-my-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 font-medium text-sky-700 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950"
                >
                  <span aria-hidden="true">⇄</span>
                  {emUso ? 'Voltar ao original' : 'Trocar pela alternativa'}
                </button>
              )}
            </div>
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
        <ComoFazer key={exibido.nome} exercicio={exibido} />
      </div>
    </li>
  );
}
