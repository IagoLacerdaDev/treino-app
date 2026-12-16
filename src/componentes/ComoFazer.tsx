import { useEffect, useState } from 'react';
import { useDados } from '../dados/contexto';
import type { Exercicio } from '../dados/schemas';

const INTERVALO_MS = 1200;

function movimentoReduzido(): boolean {
  return typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}

/** Duas ou mais imagens se alternam como animação (ou ficam lado a lado, sem animar). */
function Ilustracao({ nome, urls }: { nome: string; urls: string[] }) {
  const [atual, setAtual] = useState(0);
  const [reduzido] = useState(movimentoReduzido);
  const animar = urls.length > 1 && !reduzido;

  useEffect(() => {
    if (!animar) return;
    const id = window.setInterval(() => setAtual((i) => (i + 1) % urls.length), INTERVALO_MS);
    return () => window.clearInterval(id);
  }, [animar, urls.length]);

  const alt = (i: number) =>
    urls.length > 1 ? `${nome}, posição ${i + 1} de ${urls.length}` : nome;
  const classe = 'h-40 w-full rounded-lg bg-white object-contain';

  if (!animar) {
    return (
      <div className={`grid gap-2 ${urls.length > 1 ? 'grid-cols-2' : ''}`}>
        {urls.map((url, i) => (
          <img key={url} src={url} alt={alt(i)} loading="lazy" className={classe} />
        ))}
      </div>
    );
  }
  return <img src={urls[atual]} alt={alt(atual)} className={classe} />;
}

type Props = {
  exercicio: Exercicio;
  /** false na tela Fichas, que já mostra as dicas por extenso. */
  comDicas?: boolean;
};

/** "Como fazer": dicas, ilustração (se houver) e link para vídeo. */
export function ComoFazer({ exercicio, comDicas = true }: Props) {
  const { midia } = useDados();
  const [aberto, setAberto] = useState(false);
  const arquivos = (exercicio.imagens ?? []).filter((a) => a in midia.urls);
  const urls = arquivos.map((a) => midia.urls[a]!);
  const creditos = [...new Set(arquivos.map((a) => midia.creditos[a]).filter(Boolean))];
  const busca = encodeURIComponent(`${exercicio.nome} como fazer`);

  return (
    <details className="w-full" onToggle={(e) => setAberto(e.currentTarget.open)}>
      <summary className="inline-flex min-h-11 min-w-11 cursor-pointer items-center pr-3 text-sm font-medium text-sky-700 dark:text-sky-400">
        {comDicas ? 'Como fazer' : 'Ver execução'}
      </summary>
      <div className="space-y-2 pb-1">
        {comDicas && exercicio.dicas && (
          <p className="text-sm text-zinc-700 dark:text-zinc-300">{exercicio.dicas}</p>
        )}
        {aberto && urls.length > 0 && (
          <figure className="space-y-1">
            <Ilustracao nome={exercicio.nome} urls={urls} />
            {creditos.length > 0 && (
              <figcaption className="text-xs text-zinc-600 dark:text-zinc-400">
                {creditos.join(' · ')}
              </figcaption>
            )}
          </figure>
        )}
        <a
          href={`https://www.youtube.com/results?search_query=${busca}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center text-sm font-medium text-sky-700 underline dark:text-sky-400"
        >
          Ver vídeo no YouTube<span className="sr-only"> (abre em outra aba)</span>
        </a>
      </div>
    </details>
  );
}
