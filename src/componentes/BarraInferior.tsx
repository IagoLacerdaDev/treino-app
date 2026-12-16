import { linkRota, type Rota } from '../rotas';

const ITENS: Array<{ rota: Rota; rotulo: string; icone: string }> = [
  { rota: 'hoje', rotulo: 'Hoje', icone: 'M4 12l2-2m0 0l6-6 6 6m-12 0v8h4v-5h4v5h4v-8' },
  { rota: 'semana', rotulo: 'Semana', icone: 'M7 3v3m10-3v3M4 9h16M5 5h14v15H5z' },
  { rota: 'fichas', rotulo: 'Fichas', icone: 'M6 4h12v16H6zM9 8h6M9 12h6M9 16h4' },
  { rota: 'historico', rotulo: 'Histórico', icone: 'M4 19h16M7 16V10m5 6V6m5 10v-4' },
  { rota: 'registrar', rotulo: 'Registrar', icone: 'M5 13l4 4L19 7' },
];

export function BarraInferior({ atual }: { atual: Rota }) {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-zinc-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:inset-y-0 lg:right-auto lg:w-56 lg:border-t-0 lg:border-r lg:pb-0 dark:border-zinc-800 dark:bg-zinc-950/95"
    >
      <p className="hidden px-6 pt-6 pb-4 text-xl font-bold text-emerald-700 lg:block dark:text-emerald-400">
        Treino
      </p>
      <ul className="mx-auto flex max-w-xl lg:max-w-none lg:flex-col lg:gap-1 lg:px-3">
        {ITENS.map(({ rota, rotulo, icone }) => {
          const ativo = rota === atual;
          return (
            <li key={rota} className="flex-1 lg:flex-none">
              <a
                href={linkRota(rota)}
                aria-current={ativo ? 'page' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:text-base ${
                  ativo
                    ? 'text-emerald-700 lg:bg-emerald-50 dark:text-emerald-400 lg:dark:bg-emerald-950'
                    : 'text-zinc-600 lg:hover:bg-zinc-100 dark:text-zinc-400 lg:dark:hover:bg-zinc-900'
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={icone} />
                </svg>
                {rotulo}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
