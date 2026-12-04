import type { Slide, WrapProject } from '../schema/wrap.schema';
import { resolveAudioPreset } from './audioPresets';
import { buildEnergyTimeline, scheduleProceduralLoop } from './proceduralAudio';

export type ExportAudioMode = 'none' | 'sfx' | 'file';

export interface PreparedAudioPcm {
  left: Float32Array;
  right: Float32Array;
  sampleRate: number;
}

const SAMPLE_RATE = 48_000;

function scheduleTone(
  ctx: OfflineAudioContext,
  destination: AudioNode,
  startSec: number,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, startSec);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startSec + durationSec);

  const endSec = startSec + durationSec;
  const attackEnd = startSec + Math.min(0.03, durationSec * 0.3);
  const releaseStart = Math.max(attackEnd, endSec - Math.min(0.04, durationSec * 0.35));
  gain.gain.setValueAtTime(0.0001, startSec);
  gain.gain.linearRampToValueAtTime(gainPeak, attackEnd);
  gain.gain.setValueAtTime(gainPeak, releaseStart);
  gain.gain.exponentialRampToValueAtTime(0.0001, endSec);

  osc.connect(gain);
  gain.connect(destination);

  osc.start(startSec);
  osc.stop(startSec + durationSec + 0.01);
}

function scheduleSlideSfx(
  ctx: OfflineAudioContext,
  destination: AudioNode,
  slideType: Slide['type'],
  offsetSec: number
): void {
  switch (slideType) {
    case 'hero':
      scheduleTone(ctx, destination, offsetSec, 220, 440, 0.14, 'sine', 0.12);
      break;
    case 'big-stat':
      scheduleTone(ctx, destination, offsetSec, 130, 65, 0.16, 'triangle', 0.14);
      break;
    case 'comparison':
      scheduleTone(ctx, destination, offsetSec, 320, 480, 0.09, 'sine', 0.1);
      scheduleTone(ctx, destination, offsetSec + 0.07, 480, 640, 0.1, 'sine', 0.1);
      break;
    case 'summary':
      scheduleTone(ctx, destination, offsetSec, 440, 554, 0.14, 'triangle', 0.1);
      scheduleTone(ctx, destination, offsetSec + 0.05, 554, 659, 0.16, 'triangle', 0.1);
      break;
    default:
      scheduleTone(ctx, destination, offsetSec, 360, 520, 0.1, 'sine', 0.09);
      break;
  }
}

export async function renderExportAudioPcm(
  project: WrapProject,
  mode: ExportAudioMode,
  audioFile?: File | null
): Promise<PreparedAudioPcm | null> {
  if (mode === 'none' || typeof OfflineAudioContext === 'undefined') {
    return null;
  }

  const totalSec = project.slides.reduce((acc, s) => acc + s.durationMs, 0) / 1000;
  if (totalSec <= 0) return null;

  const totalSamples = Math.max(1, Math.ceil(totalSec * SAMPLE_RATE));
  const offlineCtx = new OfflineAudioContext(2, totalSamples, SAMPLE_RATE);
  const masterGain = offlineCtx.createGain();
  const compressor = offlineCtx.createDynamicsCompressor();
  masterGain.gain.setValueAtTime(0.82, 0);
  compressor.threshold.setValueAtTime(-10, 0);
  compressor.knee.setValueAtTime(8, 0);
  compressor.ratio.setValueAtTime(8, 0);
  compressor.attack.setValueAtTime(0.04, 0);
  compressor.release.setValueAtTime(0.05, 0);
  masterGain.connect(compressor);
  compressor.connect(offlineCtx.destination);

  if (mode === 'sfx') {
    const preset = resolveAudioPreset(project.themeId, project.soundPreset);
    if (preset) {
      scheduleProceduralLoop(offlineCtx, masterGain, {
        preset: preset.id,
        startTimeSec: 0,
        durationSec: totalSec,
        energyTimeline: buildEnergyTimeline(project.slides),
      });
    }
    let offsetSec = 0;
    for (const slide of project.slides) {
      scheduleSlideSfx(offlineCtx, masterGain, slide.type, offsetSec);
      offsetSec += slide.durationMs / 1000;
    }
  } else if (mode === 'file') {
    if (!audioFile) return null;
    const decoded = await offlineCtx.decodeAudioData(await audioFile.arrayBuffer());
    const source = offlineCtx.createBufferSource();
    source.buffer = decoded;
    source.loop = true;

    const gain = offlineCtx.createGain();
    const fadeStart = Math.max(0, totalSec - 0.5);
    gain.gain.setValueAtTime(0.0001, 0);
    gain.gain.linearRampToValueAtTime(0.85, 0.15);
    gain.gain.setValueAtTime(0.85, fadeStart);
    gain.gain.linearRampToValueAtTime(0.0001, totalSec);

    source.connect(gain);
    gain.connect(masterGain);
    source.start(0);
    source.stop(totalSec);
  }

  const rendered = await offlineCtx.startRendering();
  const left = new Float32Array(rendered.getChannelData(0));
  const right = new Float32Array(
    rendered.numberOfChannels > 1 ? rendered.getChannelData(1) : rendered.getChannelData(0)
  );

  return { left, right, sampleRate: SAMPLE_RATE };
}
