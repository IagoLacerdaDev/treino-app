import brutos, { midia } from 'virtual:dados';
import { carregarDados, type Dados } from '../dados/carregar';

/** Dados de exemplo já validados, para os testes. */
export function dadosTeste(): Dados {
  const r = carregarDados(brutos, midia);
  if (!r.ok) throw new Error(JSON.stringify(r.erros));
  return structuredClone(r.dados);
}
