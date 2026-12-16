import { useCallback, useMemo, useSyncExternalStore } from 'react';
import type { ZodType } from 'zod';

const ouvintes = new Set<() => void>();

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  const aoMudarOutraAba = (e: StorageEvent) => e.key?.startsWith('treino:') && ouvinte();
  window.addEventListener('storage', aoMudarOutraAba);
  return () => {
    ouvintes.delete(ouvinte);
    window.removeEventListener('storage', aoMudarOutraAba);
  };
}

function interpretar<T>(bruto: string | null, schema: ZodType<T>, padrao: T): T {
  if (bruto === null) return padrao;
  try {
    const r = schema.safeParse(JSON.parse(bruto));
    return r.success ? r.data : padrao;
  } catch {
    return padrao;
  }
}

/** Lê um valor do localStorage; ausente ou inválido → padrão. */
export function lerJson<T>(chave: string, schema: ZodType<T>, padrao: T): T {
  return interpretar(localStorage.getItem(chave), schema, padrao);
}

export function gravarJson(chave: string, valor: unknown): void {
  localStorage.setItem(chave, JSON.stringify(valor));
  ouvintes.forEach((o) => o());
}

export function removerChave(chave: string): void {
  localStorage.removeItem(chave);
  ouvintes.forEach((o) => o());
}

/** Estado reativo guardado no localStorage, sincronizado entre componentes. */
export function useArmazenado<T>(
  chave: string,
  schema: ZodType<T>,
  padrao: T,
): [T, (f: (atual: T) => T) => void] {
  const bruto = useSyncExternalStore(assinar, () => localStorage.getItem(chave));
  const valor = useMemo(() => interpretar(bruto, schema, padrao), [bruto, schema, padrao]);
  const atualizar = useCallback(
    (f: (atual: T) => T) => gravarJson(chave, f(lerJson(chave, schema, padrao))),
    [chave, schema, padrao],
  );
  return [valor, atualizar];
}
