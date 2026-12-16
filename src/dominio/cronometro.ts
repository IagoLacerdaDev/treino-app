import { useEffect, useState } from 'react';
import { z } from 'zod';
import { useArmazenado } from '../armazenamento/local';
import { alertarFim, prepararAudio } from './alerta';

export const ATALHOS_DESCANSO = [60, 75, 90] as const;

/** Segundos que faltam (inteiros, arredondados para cima, nunca negativos). */
export function restante(fimEm: number | null, agora: number): number {
  if (fimEm === null) return 0;
  return Math.max(0, Math.ceil((fimEm - agora) / 1000));
}

export function formatarTempo(segundos: number): string {
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
}

const estadoSchema = z.object({ fimEm: z.number().nullable(), avisado: z.boolean() });
const PARADO = { fimEm: null, avisado: false };

/** Cronômetro guardado pelo horário de término: sobrevive a tela bloqueada e recarga. */
export function useCronometro() {
  const [estado, atualizar] = useArmazenado('treino:v1:descanso', estadoSchema, PARADO);
  const [agora, setAgora] = useState(() => Date.now());

  useEffect(() => {
    if (estado.fimEm === null) return;
    const id = setInterval(() => setAgora(Date.now()), 250);
    return () => clearInterval(id);
  }, [estado.fimEm]);

  const restanteS = restante(estado.fimEm, agora);
  const terminou = estado.fimEm !== null && restanteS === 0;

  useEffect(() => {
    if (terminou && !estado.avisado) {
      atualizar((e) => ({ ...e, avisado: true }));
      alertarFim();
    }
  }, [terminou, estado.avisado, atualizar]);

  return {
    restanteS,
    ativo: estado.fimEm !== null && restanteS > 0,
    terminou,
    iniciar(segundos: number) {
      prepararAudio();
      const inicio = Date.now();
      setAgora(inicio);
      atualizar(() => ({ fimEm: inicio + segundos * 1000, avisado: false }));
    },
    parar() {
      atualizar(() => PARADO);
    },
  };
}
