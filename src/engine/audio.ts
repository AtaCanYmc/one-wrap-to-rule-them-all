import type { SoundPreset, ThemeId, Slide } from '../schema/wrap.schema';
import { resolveAudioPreset } from './audioPresets';
import { buildEnergyTimeline, scheduleProceduralLoop, type ProceduralLoopHandle } from './proceduralAudio';

let audioCtx: AudioContext | null = null;
let activeLoop: ProceduralLoopHandle | null = null;
let masterInput: GainNode | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Context =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return null;
    try {
      audioCtx = new Context();
    } catch {
      return null;
    }
  }
  return audioCtx;
}

function getMasterInput(ctx: AudioContext): GainNode {
  if (masterInput) return masterInput;
  const gain = ctx.createGain();
  const compressor = ctx.createDynamicsCompressor();
  gain.gain.setValueAtTime(0.8, ctx.currentTime);
  compressor.threshold.setValueAtTime(-10, ctx.currentTime);
  compressor.knee.setValueAtTime(8, ctx.currentTime);
  compressor.ratio.setValueAtTime(8, ctx.currentTime);
  compressor.attack.setValueAtTime(0.04, ctx.currentTime);
  compressor.release.setValueAtTime(0.05, ctx.currentTime);
  gain.connect(compressor);
  compressor.connect(ctx.destination);
  masterInput = gain;
  return gain;
}

export function unlockAudioContext(): void {
  const ctx = getAudioContext();
  if (ctx?.state === 'suspended') void ctx.resume().catch(() => undefined);
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number,
  delaySec = 0
): void {
  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + durationSec);

  gain.gain.setValueAtTime(0.0001, start);
  const attackEnd = start + Math.min(0.03, durationSec * 0.3);
  const releaseStart = Math.max(attackEnd, start + durationSec - Math.min(0.04, durationSec * 0.35));
  gain.gain.linearRampToValueAtTime(gainPeak, attackEnd);
  gain.gain.setValueAtTime(gainPeak, releaseStart);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(getMasterInput(ctx));

  osc.start(start);
  osc.stop(start + durationSec + 0.01);
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
}

export function playQuizFeedbackSfx(correct: boolean): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    unlockAudioContext();
    if (correct) {
      playTone(ctx, 523, 659, 0.1, 'sine', 0.055);
      playTone(ctx, 659, 880, 0.14, 'triangle', 0.055, 0.06);
    } else {
      playTone(ctx, 220, 160, 0.14, 'triangle', 0.05);
    }
  } catch {
    // Audio support may be unavailable in the current browser context.
  }
}

export function playTransitionSfx(slideType: Slide['type']): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    unlockAudioContext();

    switch (slideType) {
      case 'hero':
        playTone(ctx, 220, 440, 0.14, 'sine', 0.06);
        break;
      case 'big-stat':
        playTone(ctx, 130, 65, 0.16, 'triangle', 0.08);
        playTone(ctx, 520, 780, 0.12, 'sine', 0.045, 0.04);
        break;
      case 'top-list':
        playTone(ctx, 392, 523, 0.09, 'triangle', 0.045);
        playTone(ctx, 523, 659, 0.11, 'sine', 0.04, 0.06);
        break;
      case 'persona':
        playTone(ctx, 330, 440, 0.12, 'triangle', 0.05);
        playTone(ctx, 440, 554, 0.13, 'sine', 0.05, 0.05);
        playTone(ctx, 659, 880, 0.16, 'sine', 0.04, 0.1);
        break;
      case 'comparison':
        playTone(ctx, 320, 480, 0.09, 'sine', 0.05);
        playTone(ctx, 480, 640, 0.1, 'sine', 0.05, 0.07);
        break;
      case 'summary':
        playTone(ctx, 440, 554, 0.14, 'triangle', 0.05);
        playTone(ctx, 554, 659, 0.16, 'triangle', 0.05, 0.05);
        playTone(ctx, 659, 880, 0.2, 'sine', 0.04, 0.11);
        break;
      default:
        playTone(ctx, 360, 520, 0.1, 'sine', 0.045);
        break;
    }
  } catch {
    // Audio support may be unavailable in the current browser context.
  }
}

export function startProceduralSoundtrack(
  themeId: ThemeId,
  soundPreset: SoundPreset | undefined,
  durationSec: number,
  elapsedSec: number,
  slides?: Slide[]
): void {
  stopProceduralSoundtrack();
  const ctx = getAudioContext();
  const preset = resolveAudioPreset(themeId, soundPreset);
  if (!ctx || !preset || durationSec <= elapsedSec) return;
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
  activeLoop = scheduleProceduralLoop(ctx, getMasterInput(ctx), {
    preset: preset.id,
    startTimeSec: ctx.currentTime + 0.04,
    durationSec,
    offsetSec: elapsedSec,
    energyTimeline: slides ? buildEnergyTimeline(slides) : undefined,
  });
}

export function stopProceduralSoundtrack(): void {
  activeLoop?.stop();
  activeLoop = null;
}

export function getBeatPulseAt(elapsedMs: number, bpm: number): number {
  if (!Number.isFinite(elapsedMs) || !Number.isFinite(bpm) || elapsedMs < 0 || bpm <= 0) {
    return 0;
  }
  const beatPosition = (elapsedMs * bpm) / 60_000;
  const beatPhase = beatPosition - Math.floor(beatPosition);
  return Math.max(0, Math.min(1, Math.exp(-beatPhase * 12)));
}

export { resolveAudioPreset } from './audioPresets';
