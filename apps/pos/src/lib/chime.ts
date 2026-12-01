import { useCallback, useEffect, useState } from 'react';

/** Un solo contexto de audio por pestaña; el navegador lo deja sonar hasta que alguien toca la pantalla. */
let context: AudioContext | undefined;

function audio(): AudioContext | undefined {
  try {
    context ??= new AudioContext();
    return context;
  } catch {
    return undefined;
  }
}

/** Tres notas de campana (acorde mayor hacia arriba). Sin archivo: funciona sin conexión. */
function ring(ctx: AudioContext): void {
  [880, 1108.73, 1318.51].forEach((frequency, index) => {
    const start = ctx.currentTime + index * 0.16;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.4, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.95);
  });
}

/**
 * Alerta sonora del avisador (RF14). `enabled` dice si el navegador ya deja sonar;
 * si no, `enable` va en un botón (hace falta un toque).
 */
export function useChime(): { enabled: boolean; enable: () => void; play: () => void } {
  const [enabled, setEnabled] = useState(() => audio()?.state === 'running');

  useEffect(() => {
    const ctx = audio();
    if (!ctx) return;
    const update = () => setEnabled(ctx.state === 'running');
    // Cualquier toque en la pantalla desbloquea el sonido
    const unlock = () => void ctx.resume();
    ctx.addEventListener('statechange', update);
    document.addEventListener('pointerdown', unlock);
    document.addEventListener('keydown', unlock);
    return () => {
      ctx.removeEventListener('statechange', update);
      document.removeEventListener('pointerdown', unlock);
      document.removeEventListener('keydown', unlock);
    };
  }, []);

  const enable = useCallback(() => void audio()?.resume(), []);
  const play = useCallback(() => {
    const ctx = audio();
    if (ctx?.state === 'running') ring(ctx);
  }, []);

  return { enabled, enable, play };
}
