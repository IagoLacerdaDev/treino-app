// Paleta categórica validada (skill dataviz, ordem fixa): a cor segue a atividade,
// pela ordem em atividades.json, nunca pela posição no gráfico.
const CLARO = [
  '#257de0',
  '#f47230',
  '#00b894',
  '#f2a600',
  '#ee7fac',
  '#008a17',
  '#6a4ce2',
  '#ec4647',
];
const ESCURO = [
  '#338ced',
  '#e76624',
  '#00a888',
  '#d28e05',
  '#e24d8b',
  '#0aac23',
  '#9887ef',
  '#eb6263',
];

export type Tema = {
  serie: string[];
  outros: string;
  superficie: string;
  texto: string;
  textoSecundario: string;
  grade: string;
};

export function temaAtual(): Tema {
  const escuro = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  return escuro
    ? {
        serie: ESCURO,
        outros: '#7a7a7a',
        superficie: '#18181b',
        texto: '#efefef',
        textoSecundario: '#9c9c9c',
        grade: '#2e2e2e',
      }
    : {
        serie: CLARO,
        outros: '#9a9a9a',
        superficie: '#ffffff',
        texto: '#191919',
        textoSecundario: '#666666',
        grade: '#e8e8e8',
      };
}
