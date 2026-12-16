import type { Exercicio } from '../../dados/schemas';
import { ComoFazer } from '../../componentes/ComoFazer';
import { useDados } from '../../dados/contexto';

function ListaExercicios({ exercicios }: { exercicios: Exercicio[] }) {
  return (
    <ol className="mt-3 space-y-3">
      {exercicios.map((ex) => (
        <li key={ex.nome} className="border-t border-zinc-200 pt-3 dark:border-zinc-800">
          <p className="font-semibold">{ex.nome}</p>
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
            {ex.seriesReps}
          </p>
          {ex.alternativa && <p className="text-sm">Alternativa: {ex.alternativa}</p>}
          {ex.dicas && <p className="text-sm text-zinc-600 dark:text-zinc-400">{ex.dicas}</p>}
          <ComoFazer exercicio={ex} comDicas={false} />
        </li>
      ))}
    </ol>
  );
}

function Bloco({
  titulo,
  subtitulo,
  exercicios,
}: {
  titulo: string;
  subtitulo?: string;
  exercicios: Exercicio[];
}) {
  return (
    <details className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <summary className="flex min-h-11 cursor-pointer flex-col justify-center">
        <span className="font-bold">{titulo}</span>
        {subtitulo && <span className="text-sm text-zinc-600 dark:text-zinc-400">{subtitulo}</span>}
      </summary>
      <ListaExercicios exercicios={exercicios} />
    </details>
  );
}

export function TelaFichas() {
  const { fichas, roteiros } = useDados();
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Fichas</h1>
      <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 lg:space-y-0">
        {fichas.map((f) => (
          <Bloco
            key={f.id}
            titulo={`Ficha ${f.id}${f.diaSugerido ? ` (${f.diaSugerido})` : ''}`}
            subtitulo={f.descricao}
            exercicios={f.exercicios}
          />
        ))}
      </div>
      {roteiros.length > 0 && (
        <>
          <h2 className="pt-2 text-lg font-bold">Roteiros</h2>
          <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 lg:space-y-0">
            {roteiros.map((r) => (
              <Bloco
                key={r.id}
                titulo={r.titulo}
                subtitulo={r.descricao}
                exercicios={r.exercicios}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
