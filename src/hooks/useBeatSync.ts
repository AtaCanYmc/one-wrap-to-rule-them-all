import { useEffect, useRef, useState } from 'react';
import { getBeatPulseAt } from '../engine/audio';

export function useBeatSync(bpm: number, active: boolean, elapsedMs: number): number {
  const [pulse, setPulse] = useState(0);
  const elapsedRef = useRef(elapsedMs);
  elapsedRef.current = elapsedMs;

  useEffect(() => {
    if (!active || bpm <= 0) {
      setPulse(0);
      return;
    }

    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionPreference.matches) {
      setPulse(0);
      return;
    }

    let frameId = 0;
    let lastUpdate = 0;
    const update = (now: number) => {
      if (now - lastUpdate >= 40) {
        setPulse(getBeatPulseAt(elapsedRef.current, bpm));
        lastUpdate = now;
      }
      frameId = requestAnimationFrame(update);
    };

    frameId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frameId);
  }, [active, bpm]);

  return pulse;
}
