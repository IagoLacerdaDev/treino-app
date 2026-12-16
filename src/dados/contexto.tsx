import { createContext, useContext, type ReactNode } from 'react';
import type { Dados } from './carregar';

const ContextoDados = createContext<Dados | null>(null);

export function ProvedorDados({ dados, children }: { dados: Dados; children: ReactNode }) {
  return <ContextoDados.Provider value={dados}>{children}</ContextoDados.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDados(): Dados {
  const dados = useContext(ContextoDados);
  if (!dados) throw new Error('useDados fora de ProvedorDados');
  return dados;
}
