let contexto: AudioContext | null = null;

/** Cria o áudio num toque do usuário (exigência do Safari). */
export function prepararAudio(): void {
  try {
    contexto ??= new AudioContext();
    void contexto.resume();
  } catch {
    contexto = null;
  }
}

function bipe(): void {
  if (!contexto) return;
  const osc = contexto.createOscillator();
  const ganho = contexto.createGain();
  osc.frequency.value = 880;
  ganho.gain.setValueAtTime(0.3, contexto.currentTime);
  ganho.gain.exponentialRampToValueAtTime(0.001, contexto.currentTime + 0.3);
  osc.connect(ganho).connect(contexto.destination);
  osc.start();
  osc.stop(contexto.currentTime + 0.3);
}

/** Fim do descanso: vibra (onde existir), toca um bipe e pisca a tela. */
export function alertarFim(): void {
  navigator.vibrate?.([200, 100, 200]);
  bipe();
  const raiz = document.documentElement;
  raiz.classList.add('flash-fim');
  setTimeout(() => raiz.classList.remove('flash-fim'), 1500);
}
