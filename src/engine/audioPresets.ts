import type { SoundPreset, ThemeId } from '../schema/wrap.schema';

export type AudioPresetId =
  | 'acid-pulse'
  | 'noir-lofi'
  | 'vapor-synth'
  | 'cyber-arp'
  | 'matcha-ambient'
  | 'golden-bossa'
  | 'midnight-techno'
  | 'chiptune-arcade'
  | 'cinematic-swell';

export interface AudioPreset {
  id: AudioPresetId;
  bpm: number;
  style: 'acid' | 'noir' | 'vapor' | 'cyber' | 'matcha' | 'bossa' | 'techno' | 'chiptune' | 'cinematic';
  rootHz: number;
  scale: readonly number[];
  masterGain: number;
}

export const AUDIO_PRESETS: Record<AudioPresetId, AudioPreset> = {
  'acid-pulse': {
    id: 'acid-pulse',
    bpm: 124,
    style: 'acid',
    rootHz: 55,
    scale: [0, 3, 5, 7, 10, 12, 15, 19],
    masterGain: 0.62,
  },
  'noir-lofi': {
    id: 'noir-lofi',
    bpm: 84,
    style: 'noir',
    rootHz: 65.41,
    scale: [0, 3, 5, 7, 10, 12, 15, 17],
    masterGain: 0.58,
  },
  'vapor-synth': {
    id: 'vapor-synth',
    bpm: 104,
    style: 'vapor',
    rootHz: 55,
    scale: [0, 3, 5, 7, 10, 12, 15, 19],
    masterGain: 0.56,
  },
  'cyber-arp': {
    id: 'cyber-arp',
    bpm: 132,
    style: 'cyber',
    rootHz: 49,
    scale: [0, 2, 5, 7, 9, 12, 14, 17],
    masterGain: 0.54,
  },
  'matcha-ambient': {
    id: 'matcha-ambient',
    bpm: 92,
    style: 'matcha',
    rootHz: 73.42,
    scale: [0, 2, 5, 7, 9, 12, 14, 17],
    masterGain: 0.5,
  },
  'golden-bossa': {
    id: 'golden-bossa',
    bpm: 98,
    style: 'bossa',
    rootHz: 65.41,
    scale: [0, 4, 7, 11, 14, 16, 19, 23],
    masterGain: 0.55,
  },
  'midnight-techno': {
    id: 'midnight-techno',
    bpm: 128,
    style: 'techno',
    rootHz: 49,
    scale: [0, 3, 5, 7, 10, 12, 15, 19],
    masterGain: 0.6,
  },
  'chiptune-arcade': {
    id: 'chiptune-arcade',
    bpm: 140,
    style: 'chiptune',
    rootHz: 82.41,
    scale: [0, 2, 4, 7, 9, 12, 14, 16],
    masterGain: 0.52,
  },
  'cinematic-swell': {
    id: 'cinematic-swell',
    bpm: 72,
    style: 'cinematic',
    rootHz: 55,
    scale: [0, 7, 12, 14, 19, 24],
    masterGain: 0.52,
  },
};

const THEME_PRESETS: Record<ThemeId, AudioPresetId> = {
  'spotify-2027-acid': 'acid-pulse',
  'swiss-crimson': 'acid-pulse',
  'editorial-noir': 'noir-lofi',
  'terracotta-warm': 'noir-lofi',
  'vapor-sunset': 'vapor-synth',
  'cobalt-gold': 'vapor-synth',
  'cyber-brutalism': 'cyber-arp',
  'matcha-studio': 'matcha-ambient',
};

export function resolveAudioPreset(
  themeId: ThemeId,
  overridePreset: SoundPreset = 'auto'
): AudioPreset | null {
  if (overridePreset === 'off') return null;
  const presetId = overridePreset === 'auto' ? THEME_PRESETS[themeId] : overridePreset;
  return AUDIO_PRESETS[presetId];
}
