import { useSyncExternalStore } from 'react';

export const ROTAS = ['hoje', 'semana', 'fichas', 'historico', 'registrar'] as const;
export type Rota = (typeof ROTAS)[number];

function lerRota(): Rota {
  const r = window.location.hash.replace(/^#\/?/, '');
  return (ROTAS as readonly string[]).includes(r) ? (r as Rota) : 'hoje';
}

function assinar(f: () => void) {
  window.addEventListener('hashchange', f);
  return () => window.removeEventListener('hashchange', f);
}

export function useRota(): Rota {
  return useSyncExternalStore(assinar, lerRota);
}

export const linkRota = (r: Rota) => `#/${r}`;
