import { diaSemanaDe } from '../dados/datas';
import type { DiaSemana } from '../dados/schemas';

export const NOME_DIA: Record<DiaSemana, string> = {
  segunda: 'Segunda',
  terca: 'Terça',
  quarta: 'Quarta',
  quinta: 'Quinta',
  sexta: 'Sexta',
  sabado: 'Sábado',
  domingo: 'Domingo',
};

/** "Segunda, 14/12" */
export function rotuloData(iso: string): string {
  const [, mes, dia] = iso.split('-');
  return `${NOME_DIA[diaSemanaDe(iso)]}, ${dia}/${mes}`;
}
