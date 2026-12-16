import { lerCsv } from './csv';
import { normalizar, type ErroDados } from './erros';
import type { Exercicio, Ficha } from './schemas';

const TITULO = /^Ficha\s+(\S+?)\s*(?:\(([^)]+)\))?\s*:\s*(.+)$/i;
const ARQUIVO = 'fichas.csv' as const;

type Colunas = {
  nome: number;
  series: number;
  alternativa: number;
  dicas: number;
  imagem: number;
};

function lerCabecalho(celulas: string[]): Colunas | null {
  const n = celulas.map(normalizar);
  if (n[0] !== 'exercicio') return null;
  const achar = (prefixo: string, padrao: number) => {
    const i = n.findIndex((c) => c.startsWith(prefixo));
    return i === -1 ? padrao : i;
  };
  return {
    nome: 0,
    series: achar('series', 1),
    alternativa: achar('alternativa', 2),
    dicas: achar('dicas', 3),
    imagem: achar('image', -1),
  };
}

export function parseFichas(texto: string): { fichas: Ficha[]; erros: ErroDados[] } {
  const linhas = lerCsv(texto);
  const fichas: Ficha[] = [];
  const erros: ErroDados[] = [];
  let atual: { ficha: Ficha; linha: number } | null = null;
  let colunas: Colunas | null = null;
  let esperandoCabecalho = false;

  const fechar = () => {
    if (!atual) return;
    const { ficha, linha } = atual;
    if (ficha.exercicios.length === 0) {
      erros.push({ arquivo: ARQUIVO, linha, mensagem: `A ficha ${ficha.id} não tem exercícios.` });
    } else if (fichas.some((f) => f.id === ficha.id)) {
      erros.push({ arquivo: ARQUIVO, linha, mensagem: `Existe mais de uma ficha ${ficha.id}.` });
    } else {
      fichas.push(ficha);
    }
    atual = null;
    colunas = null;
  };

  linhas.forEach((celulas, i) => {
    const numero = i + 1;
    if (celulas.length === 0) {
      if (esperandoCabecalho) return;
      fechar();
      return;
    }
    const titulo = TITULO.exec(celulas[0] ?? '');
    if (titulo && celulas.slice(1).every((c) => c === '')) {
      fechar();
      atual = {
        linha: numero,
        ficha: {
          id: titulo[1]!,
          ...(titulo[2] ? { diaSugerido: titulo[2].trim() } : {}),
          descricao: titulo[3]!.trim(),
          exercicios: [],
        },
      };
      esperandoCabecalho = true;
      return;
    }
    if (esperandoCabecalho) {
      esperandoCabecalho = false;
      colunas = lerCabecalho(celulas);
      if (!colunas) {
        erros.push({
          arquivo: ARQUIVO,
          linha: numero,
          mensagem:
            'Era esperada a linha de cabeçalho (Exercício; Séries x repetições; Alternativa; Dicas de execução) logo após o título.',
        });
        atual = null;
      }
      return;
    }
    if (!atual || !colunas) {
      erros.push({
        arquivo: ARQUIVO,
        linha: numero,
        mensagem: 'Linha fora de uma ficha. Toda tabela começa com "Ficha X: descrição".',
      });
      return;
    }
    const cols: Colunas = colunas;
    const nome = celulas[cols.nome] ?? '';
    const seriesReps = celulas[cols.series] ?? '';
    if (!nome) {
      erros.push({
        arquivo: ARQUIVO,
        linha: numero,
        campo: 'Exercício',
        mensagem: 'Exercício sem nome.',
      });
      return;
    }
    if (!seriesReps) {
      erros.push({
        arquivo: ARQUIVO,
        linha: numero,
        campo: 'Séries x repetições',
        mensagem: `"${nome}" está sem séries x repetições.`,
      });
      return;
    }
    const alternativa = celulas[cols.alternativa] ?? '';
    const dicas = celulas[cols.dicas] ?? '';
    const imagens = (cols.imagem === -1 ? '' : (celulas[cols.imagem] ?? ''))
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);
    const exercicio: Exercicio = {
      nome,
      seriesReps,
      ...(alternativa ? { alternativa } : {}),
      ...(dicas ? { dicas } : {}),
      ...(imagens.length > 0 ? { imagens } : {}),
    };
    if (atual.ficha.exercicios.some((e) => e.nome === nome)) {
      erros.push({
        arquivo: ARQUIVO,
        linha: numero,
        campo: 'Exercício',
        mensagem: `"${nome}" aparece duas vezes na ficha ${atual.ficha.id}. Use nomes diferentes (ex.: "${nome} (final)").`,
      });
      return;
    }
    atual.ficha.exercicios.push(exercicio);
  });
  fechar();
  return { fichas, erros };
}
