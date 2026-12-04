import { afterEach, describe, expect, it, vi } from 'vitest';
import { getBeatPulseAt, resolveAudioPreset } from '../audio';
import { AUDIO_PRESETS } from '../audioPresets';
import { buildEnergyTimeline, getSlideEnergy, scheduleProceduralLoop } from '../proceduralAudio';
import { renderExportAudioPcm } from '../exportAudio';
import {
  ThemeIdSchema,
  WrapProjectSchema,
  type ThemeId,
  type WrapProject,
} from '../../schema/wrap.schema';

function fakeParam() {
  return {
    value: 0,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  };
}

function fakeNode() {
  return {
    connect: vi.fn(),
    disconnect: vi.fn(),
  };
}

class FakeAudioContext {
  currentTime = 0;
  sampleRate = 48_000;
  destination = fakeNode();
  sources: Array<{ start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }> = [];
  compressor = {
    ...fakeNode(),
    threshold: fakeParam(),
    knee: fakeParam(),
    ratio: fakeParam(),
    attack: fakeParam(),
    release: fakeParam(),
  };

  createGain() {
    return { ...fakeNode(), gain: fakeParam() };
  }

  createDynamicsCompressor() {
    return this.compressor;
  }

  createBiquadFilter() {
    return {
      ...fakeNode(),
      type: 'lowpass',
      frequency: fakeParam(),
      Q: fakeParam(),
    };
  }

  createOscillator() {
    const source = {
      ...fakeNode(),
      type: 'sine',
      frequency: fakeParam(),
      detune: fakeParam(),
      onended: null as (() => void) | null,
      start: vi.fn(),
      stop: vi.fn(),
    };
    this.sources.push(source);
    return source;
  }

  createBufferSource() {
    const source = {
      ...fakeNode(),
      buffer: null,
      onended: null as (() => void) | null,
      start: vi.fn(),
      stop: vi.fn(),
    };
    this.sources.push(source);
    return source;
  }

  createBuffer(_channels: number, length: number, _sampleRate: number) {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }
}

class FakeOfflineAudioContext extends FakeAudioContext {
  static instances: FakeOfflineAudioContext[] = [];
  numberOfChannels = 2;
  length: number;

  constructor(_channels = 2, length = 1, sampleRate = 48_000) {
    super();
    this.length = length;
    this.sampleRate = sampleRate;
    FakeOfflineAudioContext.instances.push(this);
  }

  async startRendering() {
    const channelData = new Float32Array(this.length);
    return {
      numberOfChannels: this.numberOfChannels,
      getChannelData: () => channelData,
    };
  }
}

const validProject: WrapProject = {
  id: 'audio-test',
  title: 'Audio test',
  themeId: 'matcha-studio',
  soundPreset: 'matcha-ambient',
  slides: [
    {
      id: 'hero',
      type: 'hero',
      durationMs: 5000,
      badge: 'Test',
      title: 'Test',
      subtitle: 'A project used for schema validation.',
    },
  ],
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('procedural background audio', () => {
  it('resolves a valid preset for all eight themes and honors overrides', () => {
    const expected: Record<ThemeId, string> = {
      'spotify-2027-acid': 'acid-pulse',
      'swiss-crimson': 'acid-pulse',
      'editorial-noir': 'noir-lofi',
      'terracotta-warm': 'noir-lofi',
      'vapor-sunset': 'vapor-synth',
      'cobalt-gold': 'vapor-synth',
      'cyber-brutalism': 'cyber-arp',
      'matcha-studio': 'matcha-ambient',
    };
    for (const theme of ThemeIdSchema.options) {
      expect(resolveAudioPreset(theme)?.id).toBe(expected[theme]);
      expect(resolveAudioPreset(theme)?.bpm).toBeGreaterThan(0);
    }
    expect(resolveAudioPreset('matcha-studio', 'off')).toBeNull();
    expect(resolveAudioPreset('matcha-studio', 'acid-pulse')?.id).toBe('acid-pulse');
    expect(Object.keys(AUDIO_PRESETS)).toHaveLength(9);
  });

  it('keeps beat pulses within [0, 1] and returns zero for invalid inputs', () => {
    for (let time = 0; time <= 60_000; time += 137) {
      const pulse = getBeatPulseAt(time, 124);
      expect(pulse).toBeGreaterThanOrEqual(0);
      expect(pulse).toBeLessThanOrEqual(1);
    }
    expect(getBeatPulseAt(0, 124)).toBe(1);
    expect(getBeatPulseAt(-1, 124)).toBe(0);
    expect(getBeatPulseAt(100, 0)).toBe(0);
    expect(getBeatPulseAt(Number.NaN, 124)).toBe(0);
  });

  it('schedules a deterministic full offline timeline through a compressed master bus', () => {
    vi.stubGlobal('OfflineAudioContext', FakeOfflineAudioContext);
    const context = new FakeOfflineAudioContext();
    const secondContext = new FakeOfflineAudioContext();
    const destination = fakeNode();

    const loop = scheduleProceduralLoop(
      context as unknown as BaseAudioContext,
      destination as unknown as AudioNode,
      { preset: 'acid-pulse', startTimeSec: 0, durationSec: 2 }
    );
    scheduleProceduralLoop(
      secondContext as unknown as BaseAudioContext,
      fakeNode() as unknown as AudioNode,
      { preset: 'acid-pulse', startTimeSec: 0, durationSec: 2 }
    );

    expect(context.sources.length).toBeGreaterThan(0);
    expect(context.sources.every((source) => source.start.mock.calls.length === 1)).toBe(true);
    expect(context.sources.map((source) => source.start.mock.calls[0])).toEqual(
      secondContext.sources.map((source) => source.start.mock.calls[0])
    );
    expect(context.compressor.threshold.setValueAtTime).toHaveBeenCalledWith(-12, 0);
    expect(context.compressor.connect).toHaveBeenCalledWith(destination);
    expect(loop.stop).not.toThrow();
  });

  it('stops scheduled live nodes with a short master fade', () => {
    vi.stubGlobal('OfflineAudioContext', undefined);
    vi.useFakeTimers();
    const context = new FakeAudioContext();
    const handle = scheduleProceduralLoop(
      context as unknown as BaseAudioContext,
      context.destination as unknown as AudioNode,
      { preset: 'noir-lofi', startTimeSec: 0, durationSec: 20 }
    );

    expect(context.sources.length).toBeGreaterThan(0);
    handle.stop();
    expect(context.sources.every((source) => source.stop.mock.calls.length >= 1)).toBe(true);
    expect(context.compressor.disconnect).not.toHaveBeenCalled();
    vi.advanceTimersByTime(65);
    expect(context.compressor.disconnect).toHaveBeenCalledOnce();
  });

  it('validates sound presets in wrap project data', () => {
    expect(WrapProjectSchema.safeParse(validProject).success).toBe(true);
    expect(
      WrapProjectSchema.safeParse({ ...validProject, soundPreset: 'made-up-preset' }).success
    ).toBe(false);
  });

  it('renders procedural music and transition effects to export-ready PCM', async () => {
    vi.stubGlobal('OfflineAudioContext', FakeOfflineAudioContext);
    FakeOfflineAudioContext.instances = [];
    const audio = await renderExportAudioPcm(validProject, 'sfx');
    const context = FakeOfflineAudioContext.instances[0];

    expect(audio).not.toBeNull();
    expect(audio?.sampleRate).toBe(48_000);
    expect(audio?.left.length).toBe(240_000);
    expect(context?.sources.length).toBeGreaterThan(0);
    expect(context?.compressor.connect).toHaveBeenCalledWith(context.destination);
  });

  it('maps slide types to energy levels and scales procedural voices along an energy timeline', () => {
    expect(getSlideEnergy('hero')).toBe(1);
    expect(getSlideEnergy('comparison')).toBe(2);
    expect(getSlideEnergy('persona')).toBe(3);

    const timeline = buildEnergyTimeline([
      { type: 'hero', durationMs: 2000 },
      { type: 'persona', durationMs: 2000 },
    ]);
    expect(timeline).toEqual([
      { startSec: 0, endSec: 2, energy: 1 },
      { startSec: 2, endSec: 4, energy: 3 },
    ]);

    const ctxLow = new FakeOfflineAudioContext(2, 48_000 * 2, 48_000);
    scheduleProceduralLoop(ctxLow as unknown as AudioContext, ctxLow.destination as unknown as AudioNode, {
      preset: 'acid-pulse',
      startTimeSec: 0,
      durationSec: 2,
      energyTimeline: [{ startSec: 0, endSec: 2, energy: 1 }],
    });

    const ctxHigh = new FakeOfflineAudioContext(2, 48_000 * 2, 48_000);
    scheduleProceduralLoop(ctxHigh as unknown as AudioContext, ctxHigh.destination as unknown as AudioNode, {
      preset: 'acid-pulse',
      startTimeSec: 0,
      durationSec: 2,
      energyTimeline: [{ startSec: 0, endSec: 2, energy: 3 }],
    });

    expect(ctxHigh.sources.length).toBeGreaterThan(ctxLow.sources.length);
  });
});
