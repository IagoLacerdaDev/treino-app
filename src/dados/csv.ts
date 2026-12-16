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

function detectarSeparador(texto: string): ';' | ',' {
  const primeira = texto.split(/\r?\n/).find((l) => l.trim() !== '') ?? '';
  const pv = primeira.split(';').length;
  const v = primeira.split(',').length;
  return pv >= v ? ';' : ',';
}
