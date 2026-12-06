import { create } from 'zustand';
import { getSampleWraps, loadSamplePack, SAMPLE_IDS } from '../data/sampleWraps';
import { SlideSchema, type BrandKit, type CustomTheme, type Slide, type SoundPreset, type ThemeId, type WrapProject } from '../schema/wrap.schema';
import { decodeWrapFromHash, encodeWrapToHash, fetchWrapFromShortId, MAX_HASH_LENGTH } from '../utils/shareUrl';
import { detectInitialLocale, loadLocaleMessages, type Locale } from '../i18n/translations';
import { fuseWraps, inferFusionSources, type FusionMode } from '../utils/fuseWraps';

const MAX_HISTORY = 20;

export type SafeZoneMode = 'off' | 'universal' | 'reels' | 'tiktok' | 'shorts';
export type AppView = 'landing' | 'studio';
export type ColorMode = 'dark' | 'light';

export function detectInitialColorMode(): ColorMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem('onewrap.colorMode');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

function applyColorMode(mode: ColorMode) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.colorMode = mode;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', mode === 'light' ? '#f6f6f3' : '#0a0a0f');
  try {
    window.localStorage.setItem('onewrap.colorMode', mode);
  } catch {
    // Ignore storage access errors
  }
}

export function detectInitialView(
  hash: string = typeof window !== 'undefined' ? window.location.hash : '',
  search: string = typeof window !== 'undefined' ? window.location.search : ''
): AppView {
  if (hash.includes('wrap=')) return 'studio';
  const params = new URLSearchParams(search);
  if (
    params.get('embed') === '1' ||
    params.get('studio') === '1' ||
    params.has('s') ||
    params.has('id') ||
    Boolean(params.get('github')?.trim())
  ) {
    return 'studio';
  }
  return 'landing';
}

const VALID_SAFE_ZONES = new Set<SafeZoneMode>(['off', 'universal', 'reels', 'tiktok', 'shorts']);

function detectInitialSafeZone(): SafeZoneMode {
  if (typeof window === 'undefined') return 'off';
  try {
    const saved = window.localStorage.getItem('onewrap.safeZone') as SafeZoneMode | null;
    if (saved && VALID_SAFE_ZONES.has(saved)) return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'off';
}

interface WrapState {
  project: WrapProject;
  past: WrapProject[];
  future: WrapProject[];
  fusionSources: string[];
  pastFusionSources: string[][];
  futureFusionSources: string[][];
  importTarget: FusionMode;
  activeSlideIndex: number;
  timelineRevision: number;
  isPlaying: boolean;
  progress: number;
  isEditorOpen: boolean;
  soundEnabled: boolean;
  locale: Locale;
  safeZoneMode: SafeZoneMode;
  shareSafeMode: boolean;
  activeView: AppView;
  colorMode: ColorMode;

  setActiveView: (view: AppView) => void;
  setColorMode: (mode: ColorMode) => void;
  toggleColorMode: () => void;

  setProject: (project: WrapProject, syncHash?: boolean) => void;
  mergeIncomingProject: (incoming: WrapProject, sourceLabel: string, mode?: FusionMode) => void;
  setImportTarget: (mode: FusionMode) => void;
  selectSample: (sampleId: string) => void;
  setTheme: (themeId: ThemeId) => void;
  setCustomTheme: (customTheme?: CustomTheme) => void;
  setBrandKit: (brandKit?: BrandKit) => void;
  setSoundPreset: (soundPreset: SoundPreset) => void;
  setLocale: (locale: Locale) => void;
  setSafeZoneMode: (mode: SafeZoneMode) => void;
  toggleSafeZone: () => void;
  toggleShareSafeMode: () => void;
  setActiveSlideIndex: (index: number) => void;
  nextSlide: () => void;
  prevSlide: () => void;
  setIsPlaying: (playing: boolean) => void;
  togglePlay: () => void;
  toggleSound: () => void;
  setProgress: (progress: number) => void;
  setEditorOpen: (open: boolean) => void;
  addSlide: (slide: Slide) => void;
  updateSlide: (index: number, slide: Slide) => void;
  removeSlide: (index: number) => void;
  reorderSlides: (fromIndex: number, toIndex: number) => void;
  undo: () => void;
  redo: () => void;
  syncFromHash: () => void;
}

const initialLocale = detectInitialLocale();

function getInitialProject(): WrapProject {
  if (typeof window !== 'undefined') {
    const fromHash = decodeWrapFromHash(window.location.hash);
    if (fromHash) return fromHash;
  }
  return getSampleWraps(initialLocale)[0];
}

function syncUrlHash(project: WrapProject) {
  if (typeof window !== 'undefined') {
    const hash = encodeWrapToHash(project);
    const hashPayload = hash.slice('#wrap='.length);
    const url = hashPayload.length <= MAX_HASH_LENGTH
      ? hash
      : `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, '', url);
  }
}

function pushHistory(past: WrapProject[], current: WrapProject): WrapProject[] {
  return [...past, current].slice(-MAX_HISTORY);
}

function pushFusionSourceHistory(past: string[][], current: string[]): string[][] {
  return [...past, current].slice(-MAX_HISTORY);
}

export const useWrapStore = create<WrapState>((set, get) => ({
  activeView: typeof window === 'undefined' ? 'studio' : detectInitialView(),
  colorMode: detectInitialColorMode(),
  setActiveView: (activeView) => set({ activeView }),
  setColorMode: (colorMode) => {
    applyColorMode(colorMode);
    set({ colorMode });
  },
  toggleColorMode: () => {
    const next: ColorMode = get().colorMode === 'dark' ? 'light' : 'dark';
    applyColorMode(next);
    set({ colorMode: next });
  },
  project: getInitialProject(),
  past: [],
  future: [],
  fusionSources: [],
  pastFusionSources: [],
  futureFusionSources: [],
  importTarget: 'replace',
  activeSlideIndex: 0,
  timelineRevision: 0,
  isPlaying: true,
  progress: 0,
  isEditorOpen: false,
  soundEnabled: false,
  locale: initialLocale,
  safeZoneMode: detectInitialSafeZone(),
  shareSafeMode: (() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem('onewrap.shareSafe') === '1';
    } catch {
      return false;
    }
  })(),

  setProject: (project, syncHash = true) => {
    const { project: current, past, fusionSources, pastFusionSources } = get();
    if (syncHash) syncUrlHash(project);
    set({
      project,
      past: pushHistory(past, current),
      future: [],
      pastFusionSources: pushFusionSourceHistory(pastFusionSources, fusionSources),
      futureFusionSources: [],
      fusionSources: [],
      activeSlideIndex: 0,
      progress: 0,
      isPlaying: true,
      activeView: 'studio',
    });
  },

  mergeIncomingProject: (incoming, sourceLabel, mode = 'smart-merge') => {
    const {
      project: current,
      past,
      fusionSources,
      pastFusionSources,
      locale,
    } = get();
    const currentSources =
      fusionSources.length > 0 ? fusionSources : inferFusionSources(current);
    const combinedSourceLabel =
      mode === 'replace' ? sourceLabel : [...currentSources, sourceLabel].join(' + ');
    const result = fuseWraps({
      baseProject: current,
      incomingProject: incoming,
      sourceLabel: combinedSourceLabel,
      mode,
      locale,
    });
    const nextSources =
      mode === 'replace'
        ? []
        : [...new Set([...currentSources, sourceLabel])];
    syncUrlHash(result.project);
    set({
      project: result.project,
      past: pushHistory(past, current),
      future: [],
      pastFusionSources: pushFusionSourceHistory(pastFusionSources, fusionSources),
      futureFusionSources: [],
      fusionSources: nextSources,
      activeSlideIndex: 0,
      progress: 0,
      isPlaying: true,
      activeView: 'studio',
    });
  },

  setImportTarget: (importTarget) => set({ importTarget }),

  selectSample: (sampleId) => {
    const found = getSampleWraps(get().locale).find((w) => w.id === sampleId);
    if (!found) return;
    const { project: current, past, fusionSources, pastFusionSources } = get();
    syncUrlHash(found);
    set({
      project: found,
      past: pushHistory(past, current),
      future: [],
      pastFusionSources: pushFusionSourceHistory(pastFusionSources, fusionSources),
      futureFusionSources: [],
      fusionSources: [],
      activeSlideIndex: 0,
      progress: 0,
      isPlaying: true,
      activeView: 'studio',
    });
  },

  setTheme: (themeId) => {
    const { project: current, past, fusionSources, pastFusionSources } = get();
    const updated: WrapProject = { ...current, themeId, customTheme: undefined };
    syncUrlHash(updated);
    set({
      project: updated,
      past: pushHistory(past, current),
      future: [],
      pastFusionSources: pushFusionSourceHistory(pastFusionSources, fusionSources),
      futureFusionSources: [],
    });
  },

  setCustomTheme: (customTheme) => {
    const { project: current, past, fusionSources, pastFusionSources } = get();
    const updated: WrapProject = { ...current, customTheme };
    syncUrlHash(updated);
    set({
      project: updated,
      past: pushHistory(past, current),
      future: [],
      pastFusionSources: pushFusionSourceHistory(pastFusionSources, fusionSources),
      futureFusionSources: [],
    });
  },

  setBrandKit: (brandKit) => {
    const { project: current, past, fusionSources, pastFusionSources } = get();
    const updated: WrapProject = { ...current, brandKit };
    syncUrlHash(updated);
    set({
      project: updated,
      past: pushHistory(past, current),
      future: [],
      pastFusionSources: pushFusionSourceHistory(pastFusionSources, fusionSources),
      futureFusionSources: [],
    });
  },

  setSoundPreset: (soundPreset) => {
    const { project: current, past, fusionSources, pastFusionSources } = get();
    const updated: WrapProject = { ...current, soundPreset };
    if (soundPreset === 'auto') delete updated.soundPreset;
    syncUrlHash(updated);
    set({
      project: updated,
      past: pushHistory(past, current),
      future: [],
      pastFusionSources: pushFusionSourceHistory(pastFusionSources, fusionSources),
      futureFusionSources: [],
    });
  },

  setLocale: (locale) => {
    try {
      window.localStorage.setItem('onewrap.locale', locale);
    } catch {
      // Ignore storage errors
    }
    void Promise.all([loadLocaleMessages(locale), loadSamplePack(locale)]).then(() => {
      const { project, activeSlideIndex } = get();
      if (SAMPLE_IDS.has(project.id)) {
        const localized = getSampleWraps(locale).find((w) => w.id === project.id);
        if (localized) {
          const updated: WrapProject = {
            ...localized,
            themeId: project.themeId,
            customTheme: project.customTheme,
            brandKit: project.brandKit,
            soundPreset: project.soundPreset,
          };
          set({
            locale,
            project: updated,
            activeSlideIndex: Math.min(activeSlideIndex, updated.slides.length - 1),
          });
          return;
        }
      }
      set({ locale });
    });
  },

  setSafeZoneMode: (mode) => {
    try {
      window.localStorage.setItem('onewrap.safeZone', mode);
    } catch {
      // Ignore storage errors
    }
    set({ safeZoneMode: mode });
  },

  toggleSafeZone: () => {
    const next: SafeZoneMode = get().safeZoneMode === 'off' ? 'universal' : 'off';
    get().setSafeZoneMode(next);
  },

  toggleShareSafeMode: () => {
    const next = !get().shareSafeMode;
    try {
      window.localStorage.setItem('onewrap.shareSafe', next ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
    set({ shareSafeMode: next });
  },

  setActiveSlideIndex: (index) => {
    const max = get().project.slides.length - 1;
    const clamped = Math.max(0, Math.min(index, max));
    set((state) => ({
      activeSlideIndex: clamped,
      progress: 0,
      timelineRevision: state.timelineRevision + 1,
    }));
  },

  nextSlide: () => {
    const { activeSlideIndex, project, timelineRevision } = get();
    if (activeSlideIndex < project.slides.length - 1) {
      set({
        activeSlideIndex: activeSlideIndex + 1,
        progress: 0,
        timelineRevision: timelineRevision + 1,
      });
    } else {
      set({ activeSlideIndex: 0, progress: 0, timelineRevision: timelineRevision + 1 });
    }
  },

  prevSlide: () => {
    const { activeSlideIndex, timelineRevision } = get();
    if (activeSlideIndex > 0) {
      set({
        activeSlideIndex: activeSlideIndex - 1,
        progress: 0,
        timelineRevision: timelineRevision + 1,
      });
    } else {
      set({ activeSlideIndex: 0, progress: 0, timelineRevision: timelineRevision + 1 });
    }
  },

  setIsPlaying: (isPlaying) => set({ isPlaying }),
  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  setProgress: (progress) => set({ progress }),
  setEditorOpen: (isEditorOpen) => set({ isEditorOpen }),

  addSlide: (slide) => {
    const { project: current, past, fusionSources, pastFusionSources } = get();
    if (current.slides.length >= 20) return;
    const updated: WrapProject = {
      ...current,
      slides: [...current.slides, slide],
    };
    syncUrlHash(updated);
    set({
      project: updated,
      past: pushHistory(past, current),
      future: [],
      pastFusionSources: pushFusionSourceHistory(pastFusionSources, fusionSources),
      futureFusionSources: [],
      activeSlideIndex: updated.slides.length - 1,
      progress: 0,
    });
  },

  updateSlide: (index, slide) => {
    const { project: current, past, fusionSources, pastFusionSources } = get();
    if (index < 0 || index >= current.slides.length) return;
    const parsed = SlideSchema.safeParse(slide);
    const nextSlide = parsed.success ? parsed.data : slide;
    const updated: WrapProject = {
      ...current,
      slides: current.slides.map((s, i) => (i === index ? nextSlide : s)),
    };
    syncUrlHash(updated);
    set({
      project: updated,
      past: pushHistory(past, current),
      future: [],
      pastFusionSources: pushFusionSourceHistory(pastFusionSources, fusionSources),
      futureFusionSources: [],
    });
  },

  removeSlide: (index) => {
    const { project: current, past, activeSlideIndex, fusionSources, pastFusionSources } = get();
    if (current.slides.length <= 1) return;
    const slides = current.slides.filter((_, i) => i !== index);
    const updated: WrapProject = { ...current, slides };
    syncUrlHash(updated);
    set({
      project: updated,
      past: pushHistory(past, current),
      future: [],
      pastFusionSources: pushFusionSourceHistory(pastFusionSources, fusionSources),
      futureFusionSources: [],
      activeSlideIndex: Math.min(activeSlideIndex, slides.length - 1),
      progress: 0,
    });
  },

  reorderSlides: (fromIndex, toIndex) => {
    const { project: current, past, fusionSources, pastFusionSources } = get();
    const len = current.slides.length;
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= len ||
      toIndex >= len
    ) {
      return;
    }
    const slides = [...current.slides];
    const [moved] = slides.splice(fromIndex, 1);
    slides.splice(toIndex, 0, moved);
    const updated: WrapProject = { ...current, slides };
    syncUrlHash(updated);
    set({
      project: updated,
      past: pushHistory(past, current),
      future: [],
      pastFusionSources: pushFusionSourceHistory(pastFusionSources, fusionSources),
      futureFusionSources: [],
      activeSlideIndex: toIndex,
      progress: 0,
    });
  },

  undo: () => {
    const {
      past,
      future,
      project,
      activeSlideIndex,
      fusionSources,
      pastFusionSources,
      futureFusionSources,
    } = get();
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    const previousSources = pastFusionSources[pastFusionSources.length - 1] ?? [];
    syncUrlHash(previous);
    set({
      project: previous,
      past: past.slice(0, -1),
      future: [project, ...future].slice(0, MAX_HISTORY),
      fusionSources: previousSources,
      pastFusionSources: pastFusionSources.slice(0, -1),
      futureFusionSources: [fusionSources, ...futureFusionSources].slice(0, MAX_HISTORY),
      activeSlideIndex: Math.min(activeSlideIndex, previous.slides.length - 1),
      progress: 0,
    });
  },

  redo: () => {
    const {
      past,
      future,
      project,
      activeSlideIndex,
      fusionSources,
      pastFusionSources,
      futureFusionSources,
    } = get();
    if (future.length === 0) return;
    const next = future[0];
    const nextSources = futureFusionSources[0] ?? [];
    syncUrlHash(next);
    set({
      project: next,
      past: pushHistory(past, project),
      future: future.slice(1),
      fusionSources: nextSources,
      pastFusionSources: pushFusionSourceHistory(pastFusionSources, fusionSources),
      futureFusionSources: futureFusionSources.slice(1),
      activeSlideIndex: Math.min(activeSlideIndex, next.slides.length - 1),
      progress: 0,
    });
  },

  syncFromHash: () => {
    if (typeof window === 'undefined') return;
    const fromHash = decodeWrapFromHash(window.location.hash);
    if (!fromHash) return;
    set({
      project: fromHash,
      past: [],
      future: [],
      fusionSources: [],
      pastFusionSources: [],
      futureFusionSources: [],
      activeSlideIndex: 0,
      progress: 0,
      isPlaying: true,
      activeView: 'studio',
    });
  },
}));

if (typeof window !== 'undefined' && initialLocale !== 'tr') {
  void useWrapStore.getState().setLocale(initialLocale);
}

if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('s')) {
  void fetchWrapFromShortId(window.location.search).then((wrap) => {
    if (wrap) {
      useWrapStore.getState().setProject(wrap, false);
    }
  });
}
