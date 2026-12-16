import { useEffect, useId, useState } from 'react';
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

const LINK =
  'inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium text-sky-700 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950';

/**
 * "Como fazer": botão com a miniatura da ilustração e link de vídeo, sempre à vista.
 * O botão abre as dicas e a ilustração animada.
 */
export function ComoFazer({ exercicio, comDicas = true }: Props) {
  const { midia } = useDados();
  const idPainel = useId();
  const [aberto, setAberto] = useState(false);
  const arquivos = (exercicio.imagens ?? []).filter((a) => a in midia.urls);
  const urls = arquivos.map((a) => midia.urls[a]!);
  const creditos = [...new Set(arquivos.map((a) => midia.creditos[a]).filter(Boolean))];
  const busca = encodeURIComponent(`${exercicio.nome} como fazer`);

  return (
    <div className="w-full">
      <div className="-ml-2 flex flex-wrap items-center gap-1">
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls={idPainel}
          onClick={() => setAberto((a) => !a)}
          className={LINK}
        >
          {urls[0] && (
            <img
              src={urls[0]}
              alt=""
              className="h-9 w-12 rounded border border-zinc-200 bg-white object-contain dark:border-zinc-700"
            />
          )}
          {comDicas ? 'Como fazer' : 'Ver execução'}
          <span aria-hidden="true">{aberto ? '▴' : '▾'}</span>
        </button>
        <a
          href={`https://www.youtube.com/results?search_query=${busca}`}
          target="_blank"
          rel="noopener noreferrer"
          className={LINK}
        >
          <span aria-hidden="true">▶</span> Vídeo
          <span className="sr-only"> no YouTube (abre em outra aba)</span>
        </a>
      </div>
      <div id={idPainel} hidden={!aberto} className="space-y-2 pb-1 pt-1">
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
      </div>
    </div>
  );
}
