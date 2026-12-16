import { carregarDados, type Brutos, type Midia } from './carregar';
import type { ErroDados } from './erros';

/** "historico.csv, linha 7, campo “Data”: Data inválida: ..." */
export function descreverErro(e: ErroDados): string {
  const linha = e.linha !== undefined ? `, linha ${e.linha}` : '';
  const campo = e.campo ? `, campo “${e.campo}”` : '';
  return `${e.arquivo}${linha}${campo}: ${e.mensagem}`;
}

/** Valida os arquivos de dados como o app faria; devolve uma mensagem por problema. */
export function validarBrutos(brutos: Record<string, string>, midia?: Midia): string[] {
  const r = carregarDados(brutos as Brutos, midia);
  return r.ok ? [] : r.erros.map(descreverErro);
}
