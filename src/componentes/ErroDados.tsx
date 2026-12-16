import type { ErroDados as Erro } from '../dados/erros';

export function ErroDados({ erros }: { erros: Erro[] }) {
  return (
    <main className="mx-auto min-h-dvh max-w-xl p-4" role="alert">
      <h1 className="text-xl font-bold text-red-700 dark:text-red-400">Problema nos dados</h1>
      <p className="mt-2 text-sm">
        Corrija os arquivos abaixo na pasta de dados e publique de novo. Nada foi perdido: o
        progresso do dia continua salvo no aparelho.
      </p>
      <ul className="mt-4 space-y-3">
        {erros.map((e, i) => (
          <li
            key={i}
            className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm dark:border-red-800 dark:bg-red-950"
          >
            <p className="font-semibold">
              {e.arquivo}
              {e.linha !== undefined && <>, linha {e.linha}</>}
              {e.campo && <>, campo “{e.campo}”</>}
            </p>
            <p>{e.mensagem}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
