import { useEffect, useState } from 'react';
import { hojeISO } from './datas';

/**
 * Data local de hoje, atualizada à meia-noite e quando o app volta ao primeiro plano
 * (o PWA do iPhone pode ficar dias aberto em segundo plano).
 */
export function useHoje(): string {
  const [hoje, setHoje] = useState(() => hojeISO());
  useEffect(() => {
    const atualizar = () => setHoje(hojeISO());
    let timer: ReturnType<typeof setTimeout>;
    const agendar = () => {
      const agora = new Date();
      const proximaMeiaNoite = new Date(
        agora.getFullYear(),
        agora.getMonth(),
        agora.getDate() + 1,
        0,
        0,
        1,
      );
      timer = setTimeout(() => {
        atualizar();
        agendar();
      }, proximaMeiaNoite.getTime() - agora.getTime());
    };
    const aoVoltar = () => {
      if (document.visibilityState !== 'hidden') atualizar();
    };
    agendar();
    document.addEventListener('visibilitychange', aoVoltar);
    window.addEventListener('focus', aoVoltar);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', aoVoltar);
      window.removeEventListener('focus', aoVoltar);
    };
  }, []);
  return hoje;
}
