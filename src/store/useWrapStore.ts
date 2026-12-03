import { create } from 'zustand';
import { getSampleWraps, SAMPLE_IDS } from '../data/sampleWraps';
import type { BrandKit, CustomTheme, Slide, ThemeId, WrapProject } from '../schema/wrap.schema';
import { decodeWrapFromHash, encodeWrapToHash } from '../utils/shareUrl';
import { detectInitialLocale, type Locale } from '../i18n/translations';

interface WrapState {
  project: WrapProject;
  activeSlideIndex: number;
  isPlaying: boolean;
  progress: number;
  isEditorOpen: boolean;
  soundEnabled: boolean;
  locale: Locale;

  setProject: (project: WrapProject, syncHash?: boolean) => void;
  selectSample: (sampleId: string) => void;
  setTheme: (themeId: ThemeId) => void;
  setCustomTheme: (customTheme?: CustomTheme) => void;
  setBrandKit: (brandKit?: BrandKit) => void;
  setLocale: (locale: Locale) => void;
  setActiveSlideIndex: (index: number) => void;
  nextSlide: () => void;
  prevSlide: () => void;
  setIsPlaying: (playing: boolean) => void;
  togglePlay: () => void;
  toggleSound: () => void;
  setProgress: (progress: number) => void;
  setEditorOpen: (open: boolean) => void;
  addSlide: (slide: Slide) => void;
  removeSlide: (index: number) => void;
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

export const useWrapStore = create<WrapState>((set, get) => ({
  project: getInitialProject(),
  activeSlideIndex: 0,
  isPlaying: true,
  progress: 0,
  isEditorOpen: false,
  soundEnabled: false,
  locale: initialLocale,

  setProject: (project, syncHash = true) => {
    if (syncHash) syncUrlHash(project);
    set({
      project,
      activeSlideIndex: 0,
      progress: 0,
      isPlaying: true,
    });
  },

  selectSample: (sampleId) => {
    const found = getSampleWraps(get().locale).find((w) => w.id === sampleId);
    if (!found) return;
    syncUrlHash(found);
    set({
      project: found,
      activeSlideIndex: 0,
      progress: 0,
      isPlaying: true,
    });
  },

  setTheme: (themeId) => {
    const updated: WrapProject = { ...get().project, themeId, customTheme: undefined };
    syncUrlHash(updated);
    set({ project: updated });
  },

  setCustomTheme: (customTheme) => {
    const updated: WrapProject = { ...get().project, customTheme };
    syncUrlHash(updated);
    set({ project: updated });
  },

  setBrandKit: (brandKit) => {
    const updated: WrapProject = { ...get().project, brandKit };
    syncUrlHash(updated);
    set({ project: updated });
  },

  setLocale: (locale) => {
    try {
      window.localStorage.setItem('onewrap.locale', locale);
    } catch {
      // Ignore storage errors
    }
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
    const { project } = get();
    const updated: WrapProject = {
      ...project,
      slides: [...project.slides, slide],
    };
    syncUrlHash(updated);
    set({
      project: updated,
      activeSlideIndex: updated.slides.length - 1,
      progress: 0,
    });
  },

  removeSlide: (index) => {
    const { project, activeSlideIndex } = get();
    if (project.slides.length <= 1) return;
    const slides = project.slides.filter((_, i) => i !== index);
    const updated: WrapProject = { ...project, slides };
    syncUrlHash(updated);
    set({
      project: updated,
      activeSlideIndex: Math.min(activeSlideIndex, slides.length - 1),
      progress: 0,
    });
  },

  syncFromHash: () => {
    if (typeof window === 'undefined') return;
    const fromHash = decodeWrapFromHash(window.location.hash);
    if (!fromHash) return;
    set({
      project: fromHash,
      activeSlideIndex: 0,
      progress: 0,
      isPlaying: true,
    });
  },
}));
