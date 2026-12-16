/** Lê um CSV exportado do Excel (separador `;` ou `,`, aspas, BOM, CRLF). */
export function lerCsv(texto: string): string[][] {
  const fonte = texto.replace(/^\uFEFF/, '');
  const separador = detectarSeparador(fonte);
  const linhas: string[][] = [];
  let linha: string[] = [];
  let celula = '';
  let emAspas = false;

  const fecharCelula = () => {
    linha.push(celula.trim());
    celula = '';
  };
  const fecharLinha = () => {
    fecharCelula();
    linhas.push(linha.every((c) => c === '') ? [] : linha);
    linha = [];
  };

  for (let i = 0; i < fonte.length; i++) {
    const ch = fonte[i];
    if (emAspas) {
      if (ch === '"') {
        if (fonte[i + 1] === '"') {
          celula += '"';
          i++;
        } else {
          emAspas = false;
        }
      } else {
        celula += ch;
      }
    } else if (ch === '"') {
      emAspas = true;
    } else if (ch === separador) {
      fecharCelula();
    } else if (ch === '\r') {
      if (fonte[i + 1] === '\n') i++;
      fecharLinha();
    } else if (ch === '\n') {
      fecharLinha();
    } else {
      celula += ch;
    }
  }
  if (celula !== '' || linha.length > 0) fecharLinha();
  return linhas;
}

/** Quantas vezes `sep` aparece fora de aspas numa linha. */
function contarFora(linha: string, sep: string): number {
  let n = 0;
  let emAspas = false;
  for (const ch of linha) {
    if (ch === '"') emAspas = !emAspas;
    else if (ch === sep && !emAspas) n++;
  }
  return n;
}

/**
 * Escolhe `;` ou `,` olhando as primeiras linhas, sem contar o que está entre aspas.
 * O Excel completa todas as linhas com o mesmo número de colunas, então o separador
 * certo aparece a mesma quantidade de vezes em toda linha; vírgulas soltas no texto
 * (ex.: "pernas, core, glúteo") não seguem esse padrão.
 */
function detectarSeparador(texto: string): ';' | ',' {
  const amostra = texto
    .split(/\r\n|\n|\r/)
    .filter((l) => l.trim() !== '')
    .slice(0, 20);
  const avaliar = (sep: ';' | ',') => {
    const contagens = amostra.map((l) => contarFora(l, sep));
    const constante = contagens.length > 0 && contagens.every((c) => c > 0 && c === contagens[0]);
    const linhasCom = contagens.filter((c) => c > 0).length;
    const total = contagens.reduce((a, b) => a + b, 0);
    return { constante, linhasCom, total };
  };
  const pv = avaliar(';');
  const v = avaliar(',');
  if (pv.constante !== v.constante) return pv.constante ? ';' : ',';
  if (pv.linhasCom !== v.linhasCom) return pv.linhasCom > v.linhasCom ? ';' : ',';
  return pv.total >= v.total ? ';' : ',';
}
