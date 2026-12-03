import { create } from 'zustand';
import { getSampleWraps, loadSamplePack, SAMPLE_IDS } from '../data/sampleWraps';
import { SlideSchema, type BrandKit, type CustomTheme, type Slide, type ThemeId, type WrapProject } from '../schema/wrap.schema';
import { decodeWrapFromHash, encodeWrapToHash, fetchWrapFromShortId } from '../utils/shareUrl';
import { detectInitialLocale, loadLocaleMessages, type Locale } from '../i18n/translations';

const MAX_HISTORY = 20;

export type SafeZoneMode = 'off' | 'universal' | 'reels' | 'tiktok' | 'shorts';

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
  activeSlideIndex: number;
  isPlaying: boolean;
  progress: number;
  isEditorOpen: boolean;
  soundEnabled: boolean;
  locale: Locale;
  safeZoneMode: SafeZoneMode;

  setProject: (project: WrapProject, syncHash?: boolean) => void;
  selectSample: (sampleId: string) => void;
  setTheme: (themeId: ThemeId) => void;
  setCustomTheme: (customTheme?: CustomTheme) => void;
  setBrandKit: (brandKit?: BrandKit) => void;
  setLocale: (locale: Locale) => void;
  setSafeZoneMode: (mode: SafeZoneMode) => void;
  toggleSafeZone: () => void;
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
    window.history.replaceState(null, '', encodeWrapToHash(project));
  }
}

function pushHistory(past: WrapProject[], current: WrapProject): WrapProject[] {
  return [...past, current].slice(-MAX_HISTORY);
}

export const useWrapStore = create<WrapState>((set, get) => ({
  project: getInitialProject(),
  past: [],
  future: [],
  activeSlideIndex: 0,
  isPlaying: true,
  progress: 0,
  isEditorOpen: false,
  soundEnabled: false,
  locale: initialLocale,
  safeZoneMode: detectInitialSafeZone(),

  setProject: (project, syncHash = true) => {
    const { project: current, past } = get();
    if (syncHash) syncUrlHash(project);
    set({
      project,
      past: pushHistory(past, current),
      future: [],
      activeSlideIndex: 0,
      progress: 0,
      isPlaying: true,
    });
  },

  selectSample: (sampleId) => {
    const found = getSampleWraps(get().locale).find((w) => w.id === sampleId);
    if (!found) return;
    const { project: current, past } = get();
    syncUrlHash(found);
    set({
      project: found,
      past: pushHistory(past, current),
      future: [],
      activeSlideIndex: 0,
      progress: 0,
      isPlaying: true,
    });
  },

  setTheme: (themeId) => {
    const { project: current, past } = get();
    const updated: WrapProject = { ...current, themeId, customTheme: undefined };
    syncUrlHash(updated);
    set({ project: updated, past: pushHistory(past, current), future: [] });
  },

  setCustomTheme: (customTheme) => {
    const { project: current, past } = get();
    const updated: WrapProject = { ...current, customTheme };
    syncUrlHash(updated);
    set({ project: updated, past: pushHistory(past, current), future: [] });
  },

  setBrandKit: (brandKit) => {
    const { project: current, past } = get();
    const updated: WrapProject = { ...current, brandKit };
    syncUrlHash(updated);
    set({ project: updated, past: pushHistory(past, current), future: [] });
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

  setActiveSlideIndex: (index) => {
    const max = get().project.slides.length - 1;
    const clamped = Math.max(0, Math.min(index, max));
    set({ activeSlideIndex: clamped, progress: 0 });
  },

  nextSlide: () => {
    const { activeSlideIndex, project } = get();
    if (activeSlideIndex < project.slides.length - 1) {
      set({ activeSlideIndex: activeSlideIndex + 1, progress: 0 });
    } else {
      set({ activeSlideIndex: 0, progress: 0 });
    }
  },

  prevSlide: () => {
    const { activeSlideIndex } = get();
    if (activeSlideIndex > 0) {
      set({ activeSlideIndex: activeSlideIndex - 1, progress: 0 });
    } else {
      set({ activeSlideIndex: 0, progress: 0 });
    }
  },

  setIsPlaying: (isPlaying) => set({ isPlaying }),
  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  setProgress: (progress) => set({ progress }),
  setEditorOpen: (isEditorOpen) => set({ isEditorOpen }),

  addSlide: (slide) => {
    const { project: current, past } = get();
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
      activeSlideIndex: updated.slides.length - 1,
      progress: 0,
    });
  },

  updateSlide: (index, slide) => {
    const { project: current, past } = get();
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
    });
  },

  removeSlide: (index) => {
    const { project: current, past, activeSlideIndex } = get();
    if (current.slides.length <= 1) return;
    const slides = current.slides.filter((_, i) => i !== index);
    const updated: WrapProject = { ...current, slides };
    syncUrlHash(updated);
    set({
      project: updated,
      past: pushHistory(past, current),
      future: [],
      activeSlideIndex: Math.min(activeSlideIndex, slides.length - 1),
      progress: 0,
    });
  },

  reorderSlides: (fromIndex, toIndex) => {
    const { project: current, past } = get();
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
      activeSlideIndex: toIndex,
      progress: 0,
    });
  },

  undo: () => {
    const { past, future, project, activeSlideIndex } = get();
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    syncUrlHash(previous);
    set({
      project: previous,
      past: past.slice(0, -1),
      future: [project, ...future].slice(0, MAX_HISTORY),
      activeSlideIndex: Math.min(activeSlideIndex, previous.slides.length - 1),
      progress: 0,
    });
  },

  redo: () => {
    const { past, future, project, activeSlideIndex } = get();
    if (future.length === 0) return;
    const next = future[0];
    syncUrlHash(next);
    set({
      project: next,
      past: pushHistory(past, project),
      future: future.slice(1),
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
      activeSlideIndex: 0,
      progress: 0,
      isPlaying: true,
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
