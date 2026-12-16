const pad = (n: number) => String(n).padStart(2, '0');

function montarISO(ano: number, mes: number, dia: number): string | null {
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  if (d.getUTCFullYear() !== ano || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) {
    return null;
  }
  return `${ano}-${pad(mes)}-${pad(dia)}`;
}

/** Converte datas da planilha para ISO (AAAA-MM-DD). Retorna null se inválida. */
export function lerData(texto: string): string | null {
  const t = texto.trim();
  let m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(t);
  if (m) {
    const ano = m[3]!.length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return montarISO(ano, Number(m[2]), Number(m[1]));
  }
  m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T]\d{2}:\d{2}(?::\d{2})?)?$/.exec(t);
  if (m) return montarISO(Number(m[1]), Number(m[2]), Number(m[3]));
  if (/^\d{5}$/.test(t)) {
    const serial = Number(t);
    if (serial < 20000 || serial > 80000) return null;
    const d = new Date(Date.UTC(1899, 11, 30) + serial * 86_400_000);
    return montarISO(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }
  return null;
}

/** Lê número no formato brasileiro ou internacional. Vazio → undefined; inválido → NaN. */
export function lerNumero(texto: string): number | undefined {
  const t = texto.trim();
  if (t === '') return undefined;
  let normal = t;
  if (t.includes(',')) normal = t.replace(/\./g, '').replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(normal)) return Number.NaN;
  return Number(normal);
}

export function formatarDataBR(iso: string): string {
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

export function formatarNumeroBR(n: number): string {
  return String(Math.round(n * 100) / 100).replace('.', ',');
}
