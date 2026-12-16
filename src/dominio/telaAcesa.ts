import { useEffect } from 'react';

/** Mantém a tela acesa enquanto `ativa` (Wake Lock, quando o navegador suporta). */
export function useTelaAcesa(ativa: boolean): void {
  useEffect(() => {
    if (!ativa || !('wakeLock' in navigator)) return;
    let trava: WakeLockSentinel | null = null;
    let cancelado = false;
    const pedir = async () => {
      try {
        trava = await navigator.wakeLock.request('screen');
        if (cancelado) void trava.release();
      } catch {
        trava = null;
      }
    };
    const aoVoltar = () => document.visibilityState === 'visible' && void pedir();
    void pedir();
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      cancelado = true;
      document.removeEventListener('visibilitychange', aoVoltar);
      void trava?.release();
    };
  }, [ativa]);
}
