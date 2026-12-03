import { useEffect, useState } from 'react';
import type { Slide } from '../schema/wrap.schema';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number,
  delaySec = 0
) {
  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + durationSec);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(gainPeak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + durationSec + 0.01);
}

export function playTransitionSfx(slideType: Slide['type']): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    switch (slideType) {
      case 'hero':
        playTone(ctx, 220, 440, 0.14, 'sine', 0.06);
        break;
      case 'big-stat':
        playTone(ctx, 130, 65, 0.16, 'triangle', 0.08);
        break;
      case 'comparison':
        playTone(ctx, 320, 480, 0.09, 'sine', 0.05);
        playTone(ctx, 480, 640, 0.1, 'sine', 0.05, 0.07);
        break;
      case 'summary':
        playTone(ctx, 440, 554, 0.14, 'triangle', 0.05);
        playTone(ctx, 554, 659, 0.16, 'triangle', 0.05, 0.05);
        break;
      default:
        playTone(ctx, 360, 520, 0.1, 'sine', 0.045);
        break;
    }
  } catch {
    // Ignore autoplay restrictions
  }
}

export function useBeatSync(bpm: number, active: boolean): number {
  const [beatCount, setBeatCount] = useState(0);

  useEffect(() => {
    if (!active || bpm <= 0) {
      setBeatCount(0);
      return;
    }
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const intervalMs = Math.max(200, Math.round(60_000 / bpm));
    const id = window.setInterval(() => {
      setBeatCount((c) => c + 1);
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [bpm, active]);

  return beatCount;
}
