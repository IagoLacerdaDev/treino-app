import { useId, useState } from 'react';
import { formatarNumeroBR, lerNumero } from '../dados/texto';

type Props = { rotulo: string; valor?: number; onMudar: (n: number | undefined) => void };

/** Campo numérico que aceita vírgula decimal e guarda só valores válidos. */
export function CampoNumero({ rotulo, valor, onMudar }: Props) {
  const id = useId();
  const [texto, setTexto] = useState(valor === undefined ? '' : formatarNumeroBR(valor));
  const n = lerNumero(texto);
  const invalido = n !== undefined && Number.isNaN(n);
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {rotulo}
      </label>
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        value={texto}
        aria-invalid={invalido || undefined}
        onChange={(e) => {
          setTexto(e.target.value);
          const novo = lerNumero(e.target.value);
          if (novo === undefined || !Number.isNaN(novo)) onMudar(novo);
        }}
        className="h-12 rounded-xl border border-zinc-300 bg-white px-3 text-base aria-invalid:border-red-600 dark:border-zinc-700 dark:bg-zinc-900"
      />
    </div>
  );
}
