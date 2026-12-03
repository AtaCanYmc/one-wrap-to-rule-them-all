import type { SoundPreset, ThemeId } from '../schema/wrap.schema';

export type AudioPresetId =
  | 'acid-pulse'
  | 'noir-lofi'
  | 'vapor-synth'
  | 'cyber-arp'
  | 'matcha-ambient';

export interface AudioPreset {
  id: AudioPresetId;
  bpm: number;
  style: 'acid' | 'noir' | 'vapor' | 'cyber' | 'matcha';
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
