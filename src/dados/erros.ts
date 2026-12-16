export type NomeArquivo =
  'fichas.csv' | 'historico.csv' | 'semana.json' | 'roteiros.json' | 'atividades.json';

export type ErroDados = {
  arquivo: NomeArquivo;
  linha?: number;
  campo?: string;
  mensagem: string;
};

/** Normaliza texto para comparação: minúsculas, sem acento, sem espaços extras. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}
