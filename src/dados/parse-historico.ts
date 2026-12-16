import { lerCsv } from './csv';
import { normalizar, type ErroDados } from './erros';
import type { RegistroHistorico } from './schemas';
import { lerData, lerNumero } from './texto';

const ARQUIVO = 'historico.csv' as const;

type CampoNumero = 'duracaoMin' | 'distanciaKm' | 'calorias' | 'fcMedia' | 'alcoolDoses' | 'pesoKg';
type CampoTexto = 'detalhes' | 'paceMinKm' | 'observacoes';
type Campo = 'data' | 'atividade' | CampoTexto | CampoNumero;

const PREFIXOS: Array<[string, Campo]> = [
  ['data', 'data'],
  ['atividade', 'atividade'],
  ['detalhes', 'detalhes'],
  ['duracao', 'duracaoMin'],
  ['distancia', 'distanciaKm'],
  ['pace', 'paceMinKm'],
  ['calorias', 'calorias'],
  ['fc', 'fcMedia'],
  ['alcool', 'alcoolDoses'],
  ['peso', 'pesoKg'],
  ['observacoes', 'observacoes'],
];
const NUMERICOS: CampoNumero[] = [
  'duracaoMin',
  'distanciaKm',
  'calorias',
  'fcMedia',
  'alcoolDoses',
  'pesoKg',
];
const TEXTOS: CampoTexto[] = ['detalhes', 'paceMinKm', 'observacoes'];

export function parseHistorico(texto: string): {
  registros: RegistroHistorico[];
  erros: ErroDados[];
} {
  const linhas = lerCsv(texto);
  const iCab = linhas.findIndex((l) => {
    const n = l.map(normalizar);
    return n.includes('data') && n.includes('atividade');
  });
  if (iCab === -1) {
    return {
      registros: [],
      erros: [
        {
          arquivo: ARQUIVO,
          mensagem: 'Não encontrei a linha de cabeçalho com as colunas "Data" e "Atividade".',
        },
      ],
    };
  }
  const cabecalho = linhas[iCab]!;
  const indice = new Map<Campo, { i: number; rotulo: string }>();
  cabecalho.forEach((rotulo, i) => {
    const n = normalizar(rotulo);
    const achado = PREFIXOS.find(([p]) => n.startsWith(p));
    if (achado && !indice.has(achado[1])) indice.set(achado[1], { i, rotulo });
  });
  if (!indice.has('atividade')) {
    return {
      registros: [],
      erros: [
        {
          arquivo: ARQUIVO,
          linha: iCab + 1,
          mensagem: 'O cabeçalho não tem a coluna "Atividade".',
        },
      ],
    };
  }

  const registros: RegistroHistorico[] = [];
  const erros: ErroDados[] = [];
  for (let i = iCab + 1; i < linhas.length; i++) {
    const celulas = linhas[i]!;
    if (celulas.length === 0) continue;
    const linha = i + 1;
    const valor = (c: Campo) => {
      const col = indice.get(c);
      return col ? (celulas[col.i] ?? '') : '';
    };
    const rotulo = (c: Campo) => indice.get(c)?.rotulo ?? c;

    const data = lerData(valor('data'));
    if (!data) {
      erros.push({
        arquivo: ARQUIVO,
        linha,
        campo: rotulo('data'),
        mensagem: `Data inválida: "${valor('data')}".`,
      });
      continue;
    }
    const atividade = valor('atividade');
    if (!atividade) {
      erros.push({
        arquivo: ARQUIVO,
        linha,
        campo: rotulo('atividade'),
        mensagem: 'Atividade vazia.',
      });
      continue;
    }
    const registro: RegistroHistorico = { linha, data, atividade };
    let valido = true;
    for (const c of NUMERICOS) {
      const n = lerNumero(valor(c));
      if (n === undefined) continue;
      if (Number.isNaN(n)) {
        erros.push({
          arquivo: ARQUIVO,
          linha,
          campo: rotulo(c),
          mensagem: `Número inválido: "${valor(c)}".`,
        });
        valido = false;
        break;
      }
      registro[c] = n;
    }
    if (!valido) continue;
    for (const c of TEXTOS) {
      const t = valor(c);
      if (t) registro[c] = t;
    }
    registros.push(registro);
  }
  return { registros, erros };
}
