import { AUDIO_PRESETS, type AudioPreset, type AudioPresetId } from './audioPresets';
import type { Slide } from '../schema/wrap.schema';

export type SlideEnergyLevel = 1 | 2 | 3;

export interface SlideEnergySegment {
  startSec: number;
  endSec: number;
  energy: SlideEnergyLevel;
}

export function getSlideEnergy(slideType: Slide['type']): SlideEnergyLevel {
  switch (slideType) {
    case 'hero':
      return 1;
    case 'big-stat':
    case 'top-list':
    case 'persona':
      return 3;
    default:
      return 2;
  }
}

export function buildEnergyTimeline(
  slides: Array<Pick<Slide, 'type' | 'durationMs'>>
): SlideEnergySegment[] {
  let cursor = 0;
  return slides.map((slide) => {
    const startSec = cursor;
    const endSec = cursor + slide.durationMs / 1000;
    cursor = endSec;
    return { startSec, endSec, energy: getSlideEnergy(slide.type) };
  });
}

function resolveEnergyAt(
  timeline: SlideEnergySegment[] | undefined,
  timeSec: number
): SlideEnergyLevel {
  if (!timeline || timeline.length === 0) return 2;
  for (const seg of timeline) {
    if (timeSec >= seg.startSec && timeSec < seg.endSec) return seg.energy;
  }
  return timeline[timeline.length - 1].energy;
}

export interface ProceduralLoopOptions {
  preset: AudioPresetId;
  startTimeSec: number;
  durationSec: number;
  masterGain?: number;
  offsetSec?: number;
  energyTimeline?: SlideEnergySegment[];
}

export interface ProceduralLoopHandle {
  stop: () => void;
}

interface VoiceEvent {
  timeSec: number;
  durationSec: number;
  frequencies?: number[];
  waveform?: OscillatorType;
  endFrequency?: number;
  gain: number;
  filterType?: BiquadFilterType;
  filterHz?: number;
  noise?: boolean;
}

const LOOKAHEAD_SEC = 0.1;
const SCHEDULER_INTERVAL_MS = 25;
const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function randomFor(seed: number, index: number): number {
  let value = (seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0;
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  return (value >>> 0) / 0x1_0000_0000;
}

function midiFrequency(rootHz: number, semitones: number): number {
  return rootHz * 2 ** (semitones / 12);
}

function createStepEvents(preset: AudioPreset, stepIndex: number): VoiceEvent[] {
  const barStep = ((stepIndex % 16) + 16) % 16;
  const stepSec = 60 / preset.bpm / 4;
  const timeSec = stepIndex * stepSec;
  const variation = randomFor(hashSeed(preset.id), stepIndex);
  const note = preset.scale[Math.floor(randomFor(hashSeed(`${preset.id}-notes`), stepIndex) * preset.scale.length)];
  const root = preset.rootHz;
  const events: VoiceEvent[] = [];
  const add = (event: Omit<VoiceEvent, 'timeSec'>) => events.push({ ...event, timeSec });

  if (preset.style === 'acid' || preset.style === 'cyber') {
    if (barStep === 0 || (barStep === 8 && variation > 0.18)) {
      add({
        durationSec: 0.2,
        frequencies: [root],
        endFrequency: root * 0.72,
        waveform: 'sine',
        gain: 0.34,
        filterType: 'lowpass',
        filterHz: 180,
      });
    }
    if (barStep === 4 || barStep === 12) {
      add({
        durationSec: 0.16,
        noise: true,
        gain: preset.style === 'cyber' ? 0.12 : 0.075,
        filterType: 'highpass',
        filterHz: 1600,
      });
    }
    if (barStep % (preset.style === 'cyber' ? 1 : 2) === 0 && variation > 0.12) {
      add({
        durationSec: 0.09,
        noise: true,
        gain: preset.style === 'cyber' ? 0.052 : 0.035,
        filterType: 'highpass',
        filterHz: preset.style === 'cyber' ? 7000 : 8500,
      });
    }
    if (
      preset.style === 'cyber' ||
      barStep === 2 ||
      barStep === 6 ||
      barStep === 10 ||
      barStep === 14
    ) {
      if (preset.style === 'cyber' && variation < 0.16) return events;
      const frequency = midiFrequency(root, note - 12);
      add({
        durationSec: preset.style === 'cyber' ? 0.12 : 0.17,
        frequencies: [frequency],
        endFrequency: frequency * (preset.style === 'cyber' ? 1.08 : 1.7),
        waveform: preset.style === 'cyber' ? 'square' : 'sawtooth',
        gain: preset.style === 'cyber' ? 0.075 : 0.095,
        filterType: 'lowpass',
        filterHz: preset.style === 'cyber' ? 900 : 1800,
      });
    }
    if (preset.style === 'acid' && barStep % 4 === 0) {
      const frequency = midiFrequency(root, note + 12);
      add({
        durationSec: 0.24,
        frequencies: [frequency],
        waveform: 'triangle',
        gain: 0.065,
        filterType: 'lowpass',
        filterHz: 4200,
      });
    }
    return events;
  }

  if (preset.style === 'noir') {
    if (barStep === 0 || barStep === 8) {
      add({
        durationSec: 0.22,
        frequencies: [root, midiFrequency(root, 3), midiFrequency(root, 7)],
        waveform: 'triangle',
        gain: 0.09,
        filterType: 'lowpass',
        filterHz: 520,
      });
      if (barStep === 0) {
        add({
          durationSec: 0.18,
          frequencies: [root * 1.5],
          endFrequency: root * 0.7,
          waveform: 'sine',
          gain: 0.18,
          filterType: 'lowpass',
          filterHz: 170,
        });
      }
    }
    if (barStep === 4 || barStep === 12) {
      add({
        durationSec: 0.13,
        noise: true,
        gain: 0.026,
        filterType: 'bandpass',
        filterHz: 1000,
      });
    }
    return events;
  }

  if (preset.style === 'vapor') {
    if (barStep === 0 || barStep === 8) {
      add({
        durationSec: 0.42,
        frequencies: [
          midiFrequency(root, note + 12),
          midiFrequency(root, note + 15) * 1.004,
          midiFrequency(root, note + 19) * 0.996,
        ],
        waveform: 'sawtooth',
        gain: 0.055,
        filterType: 'lowpass',
        filterHz: 1200,
      });
    }
    if (barStep % 4 === 0) {
      const frequency = midiFrequency(root, note + 24);
      add({
        durationSec: 0.2,
        frequencies: [frequency],
        waveform: 'square',
        gain: 0.042,
        filterType: 'lowpass',
        filterHz: 2600,
      });
    }
    if (barStep === 4 || barStep === 12) {
      add({
        durationSec: 0.2,
        noise: true,
        gain: 0.045,
        filterType: 'bandpass',
        filterHz: 2400,
      });
    }
    if (barStep === 0 || barStep === 10) {
      add({
        durationSec: 0.18,
        frequencies: [root],
        endFrequency: root * 0.75,
        waveform: 'sine',
        gain: 0.2,
        filterType: 'lowpass',
        filterHz: 180,
      });
    }
    return events;
  }

  if (preset.style === 'bossa') {
    if (barStep === 0 || barStep === 6 || barStep === 10) {
      add({
        durationSec: 0.28,
        frequencies: [
          midiFrequency(root, note + 12),
          midiFrequency(root, note + 16),
          midiFrequency(root, note + 23),
        ],
        waveform: 'triangle',
        gain: 0.065,
        filterType: 'lowpass',
        filterHz: 1500,
      });
    }
    if (barStep === 0 || barStep === 8) {
      add({
        durationSec: 0.22,
        frequencies: [root],
        waveform: 'sine',
        gain: 0.16,
        filterType: 'lowpass',
        filterHz: 240,
      });
    }
    if (barStep % 2 === 1 && variation > 0.18) {
      add({
        durationSec: 0.04,
        noise: true,
        gain: 0.025,
        filterType: 'highpass',
        filterHz: 6000,
      });
    }
    return events;
  }

  if (preset.style === 'techno') {
    if (barStep % 4 === 0) {
      add({
        durationSec: 0.16,
        frequencies: [root * 1.9],
        endFrequency: root * 0.65,
        waveform: 'sine',
        gain: 0.26,
        filterType: 'lowpass',
        filterHz: 200,
      });
    }
    if (barStep % 4 === 2) {
      add({
        durationSec: 0.05,
        noise: true,
        gain: 0.055,
        filterType: 'highpass',
        filterHz: 7500,
      });
    }
    if (barStep % 2 === 0 && variation > 0.2) {
      const frequency = midiFrequency(root, note + 12);
      add({
        durationSec: 0.12,
        frequencies: [frequency],
        waveform: 'sawtooth',
        gain: 0.075,
        filterType: 'lowpass',
        filterHz: 1400,
      });
    }
    return events;
  }

  if (preset.style === 'chiptune') {
    const frequency = midiFrequency(root, note + 24);
    add({
      durationSec: 0.1,
      frequencies: [frequency],
      waveform: 'square',
      gain: 0.055,
      filterType: 'lowpass',
      filterHz: 3600,
    });
    if (barStep % 4 === 0) {
      add({
        durationSec: 0.14,
        frequencies: [root * 1.5],
        waveform: 'triangle',
        gain: 0.14,
        filterType: 'lowpass',
        filterHz: 500,
      });
    }
    if (barStep === 4 || barStep === 12) {
      add({
        durationSec: 0.06,
        noise: true,
        gain: 0.04,
        filterType: 'bandpass',
        filterHz: 3000,
      });
    }
    return events;
  }

  if (preset.style === 'cinematic') {
    if (barStep === 0 || barStep === 8) {
      add({
        durationSec: 0.75,
        frequencies: [
          midiFrequency(root, note),
          midiFrequency(root, note + 7),
          midiFrequency(root, note + 12),
        ],
        waveform: 'sawtooth',
        gain: 0.05,
        filterType: 'lowpass',
        filterHz: 900,
      });
    }
    if (barStep === 0) {
      add({
        durationSec: 0.45,
        frequencies: [root],
        waveform: 'sine',
        gain: 0.18,
        filterType: 'lowpass',
        filterHz: 180,
      });
    }
    return events;
  }

  if (barStep === 0 || barStep === 8) {
    add({
      durationSec: 0.25,
      frequencies: [midiFrequency(root, note + 12), midiFrequency(root, note + 19)],
      waveform: 'sine',
      gain: 0.09,
      filterType: 'lowpass',
      filterHz: 1800,
    });
  }
  if (barStep === 0) {
    add({
      durationSec: 0.28,
      frequencies: [root * 1.5],
      endFrequency: root * 0.85,
      waveform: 'sine',
      gain: 0.085,
      filterType: 'lowpass',
      filterHz: 240,
    });
  }
  if (barStep % 4 === 2 && variation > 0.2) {
    const frequency = midiFrequency(root, note + 24);
    add({
      durationSec: 0.32,
      frequencies: [frequency],
      waveform: 'triangle',
      gain: 0.075,
      filterType: 'lowpass',
      filterHz: 3000,
    });
  }
  if (barStep === 6 || barStep === 14) {
    add({
      durationSec: 0.25,
      noise: true,
      gain: 0.012,
      filterType: 'highpass',
      filterHz: 5000,
    });
  }

  return events;
}

function getNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const existing = noiseBuffers.get(ctx);
  if (existing) return existing;
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  let state = 0x4f1bbcdc;
  for (let index = 0; index < samples.length; index++) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    samples[index] = (state >>> 0) / 0x80000000 - 1;
  }
  noiseBuffers.set(ctx, buffer);
  return buffer;
}

function scheduleVoice(
  ctx: BaseAudioContext,
  master: GainNode,
  event: VoiceEvent,
  audioTime: number,
  sources: AudioScheduledSourceNode[]
): void {
  if (event.durationSec <= 0) return;
  const duration = event.durationSec;
  const endTime = audioTime + duration;
  const voiceGain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = event.filterType ?? 'lowpass';
  filter.frequency.setValueAtTime(event.filterHz ?? 4000, audioTime);
  filter.Q.setValueAtTime(0.7, audioTime);
  voiceGain.gain.setValueAtTime(0.0001, audioTime);
  const attack = Math.min(0.03, duration * 0.28);
  const release = Math.min(0.04, duration * 0.32);
  voiceGain.gain.linearRampToValueAtTime(event.gain, audioTime + attack);
  voiceGain.gain.setValueAtTime(event.gain, Math.max(audioTime + attack, endTime - release));
  voiceGain.gain.exponentialRampToValueAtTime(0.0001, endTime);
  filter.connect(voiceGain);
  voiceGain.connect(master);

  if (event.noise) {
    const source = ctx.createBufferSource();
    source.buffer = getNoiseBuffer(ctx);
    source.connect(filter);
    source.start(audioTime);
    source.stop(endTime);
    sources.push(source);
    source.onended = () => source.disconnect();
  } else {
    for (const [index, frequency] of (event.frequencies ?? [440]).entries()) {
      const oscillator = ctx.createOscillator();
      oscillator.type = event.waveform ?? 'sine';
      oscillator.frequency.setValueAtTime(frequency, audioTime);
      if (event.endFrequency) {
        oscillator.frequency.exponentialRampToValueAtTime(
          Math.max(20, event.endFrequency),
          endTime
        );
      }
      if ((event.frequencies?.length ?? 0) > 1) {
        oscillator.detune.setValueAtTime(index === 0 ? -5 : index === 1 ? 0 : 5, audioTime);
      }
      oscillator.connect(filter);
      oscillator.start(audioTime);
      oscillator.stop(endTime);
      sources.push(oscillator);
      oscillator.onended = () => oscillator.disconnect();
    }
  }
  if (!isOfflineContext(ctx)) {
    globalThis.setTimeout(
      () => {
        filter.disconnect();
        voiceGain.disconnect();
      },
      Math.max(0, (endTime - ctx.currentTime) * 1000) + 100
    );
  }
}

function isOfflineContext(ctx: BaseAudioContext): ctx is OfflineAudioContext {
  return typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext;
}

export function scheduleProceduralLoop(
  ctx: BaseAudioContext,
  destination: AudioNode,
  options: ProceduralLoopOptions
): ProceduralLoopHandle {
  const preset = AUDIO_PRESETS[options.preset];
  const durationSec = Math.max(0, options.durationSec);
  const offsetSec = Math.max(0, Math.min(options.offsetSec ?? 0, durationSec));
  const startTime = Math.max(ctx.currentTime, options.startTimeSec);
  const endTime = startTime + (durationSec - offsetSec);
  const originTime = startTime - offsetSec;
  const masterGain = ctx.createGain();
  const compressor = ctx.createDynamicsCompressor();
  const gainValue = Math.max(0, Math.min(options.masterGain ?? preset.masterGain, 1));
  const sources: AudioScheduledSourceNode[] = [];
  const stepDuration = 60 / preset.bpm / 4;

  compressor.threshold.setValueAtTime(-12, startTime);
  compressor.knee.setValueAtTime(8, startTime);
  compressor.ratio.setValueAtTime(8, startTime);
  compressor.attack.setValueAtTime(0.04, startTime);
  compressor.release.setValueAtTime(0.05, startTime);
  masterGain.gain.setValueAtTime(0.0001, startTime);
  const fadeInEnd = Math.min(
    endTime,
    startTime + Math.min(offsetSec > 0 ? 0.05 : 0.15, Math.max(0.005, (endTime - startTime) * 0.45))
  );
  masterGain.gain.linearRampToValueAtTime(gainValue, fadeInEnd);
  const fadeOutStart = Math.max(fadeInEnd, endTime - 0.3);
  masterGain.gain.setValueAtTime(gainValue, fadeOutStart);
  masterGain.gain.linearRampToValueAtTime(0.0001, endTime);
  masterGain.connect(compressor);
  compressor.connect(destination);

  let nextStep = Math.ceil(offsetSec / stepDuration - 1e-8);
  let stopped = false;
  let intervalId: number | ReturnType<typeof setInterval> | null = null;

  const scheduleUntil = (timelineEnd: number) => {
    const limit = Math.min(durationSec, timelineEnd);
    while (!stopped && nextStep * stepDuration < limit) {
      const timelineTime = nextStep * stepDuration;
      const audioTime = originTime + timelineTime;
      if (audioTime >= startTime - 1e-7) {
        const energy = resolveEnergyAt(options.energyTimeline, timelineTime);
        const gainScale = energy === 1 ? 0.68 : energy === 3 ? 1.15 : 1;
        const filterScale = energy === 1 ? 0.72 : energy === 3 ? 1.25 : 1;
        for (const event of createStepEvents(preset, nextStep)) {
          if (energy === 1 && event.noise && (event.filterHz ?? 0) > 4000) {
            continue;
          }
          event.gain = Math.min(0.45, event.gain * gainScale);
          if (event.filterHz) event.filterHz *= filterScale;
          if (timelineTime + event.durationSec > durationSec) {
            event.durationSec = durationSec - timelineTime;
          }
          scheduleVoice(ctx, masterGain, event, audioTime, sources);
        }
      }
      nextStep++;
    }
  };

  if (isOfflineContext(ctx)) {
    scheduleUntil(durationSec);
    return { stop: () => undefined };
  }

  const tick = () => {
    const timelineNow = Math.max(offsetSec, ctx.currentTime - originTime);
    scheduleUntil(timelineNow + LOOKAHEAD_SEC);
    if (ctx.currentTime >= endTime) stop();
  };
  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (intervalId !== null) clearInterval(intervalId);
    const now = ctx.currentTime;
    const currentGain = masterGain.gain.value;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(currentGain, now);
    masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.05);
    for (const source of sources) {
      try {
        source.stop(now + 0.055);
      } catch {
        // A scheduled one-shot source may already have stopped.
      }
    }
    globalThis.setTimeout(() => {
      masterGain.disconnect();
      compressor.disconnect();
    }, 65);
  };

  tick();
  intervalId = globalThis.setInterval(tick, SCHEDULER_INTERVAL_MS);
  return { stop };
}
