import { useEffect, useRef, useState } from 'react';
import { Pause, Pencil, Play, Volume2, VolumeX, X } from 'lucide-react';
import { resolveTheme } from '../../schema/themes';
import { useWrapStore } from '../../store/useWrapStore';
import { BackgroundMesh } from '../../engine/BackgroundMesh';
import { SlideRenderer } from '../../engine/scenes/SlideRenderer';
import {
  playTransitionSfx,
  resolveAudioPreset,
  startProceduralSoundtrack,
  stopProceduralSoundtrack,
  unlockAudioContext,
} from '../../engine/audio';
import { useBeatSync } from '../../hooks/useBeatSync';
import { TRANSLATIONS } from '../../i18n/translations';
import { isEmbedMode } from '../../utils/shareUrl';
import { SafeZoneOverlay } from './SafeZoneOverlay';

export function StoryPlayer() {
  const {
    project,
    activeSlideIndex,
    timelineRevision,
    isPlaying,
    progress,
    soundEnabled,
    locale,
    safeZoneMode,
    shareSafeMode,
    setActiveSlideIndex,
    setProgress,
    nextSlide,
    prevSlide,
    setIsPlaying,
    togglePlay,
    toggleSound,
    toggleSafeZone,
    updateSlide,
  } = useWrapStore();
  const [inlineEditOpen, setInlineEditOpen] = useState(false);
  const embed = isEmbedMode();

  const theme = resolveTheme(project.themeId, project.customTheme);
  const t = TRANSLATIONS[locale];
  const activeSlide = project.slides[activeSlideIndex] ?? project.slides[0];
  const soundtrackPreset = resolveAudioPreset(project.themeId, project.soundPreset);
  const elapsedMs =
    project.slides
      .slice(0, activeSlideIndex)
      .reduce((elapsed, slide) => elapsed + slide.durationMs, 0) +
    (activeSlide?.durationMs ?? 0) * progress;
  const totalDurationSec = project.slides.reduce((total, slide) => total + slide.durationMs, 0) / 1000;
  const beatPulse = useBeatSync(
    soundtrackPreset?.bpm ?? 0,
    soundEnabled && isPlaying && soundtrackPreset !== null,
    elapsedMs
  );
  const hasMountedRef = useRef(false);

  useEffect(() => {
    if (soundEnabled && isPlaying && soundtrackPreset) {
      startProceduralSoundtrack(
        project.themeId,
        project.soundPreset,
        totalDurationSec,
        elapsedMs / 1000,
        project.slides
      );
    } else {
      stopProceduralSoundtrack();
    }
    return stopProceduralSoundtrack;
  }, [
    activeSlideIndex,
    isPlaying,
    project.id,
    project.soundPreset,
    project.slides,
    project.themeId,
    soundEnabled,
    soundtrackPreset,
    timelineRevision,
    totalDurationSec,
  ]);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (soundEnabled && activeSlide) {
      playTransitionSfx(activeSlide.type);
    }
  }, [activeSlideIndex, soundEnabled, activeSlide]);

  const holdTimerRef = useRef<number | null>(null);
  const wasHoldRef = useRef(false);
  const wasPlayingBeforeHoldRef = useRef(true);

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!isPlaying || !activeSlide) return;

    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const delta = now - lastTime;
      lastTime = now;

      const currentProgress = useWrapStore.getState().progress;
      const nextProgress = currentProgress + delta / activeSlide.durationMs;

      if (nextProgress >= 1) {
        nextSlide();
        return;
      }

      setProgress(nextProgress);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, activeSlide, activeSlideIndex, nextSlide, setProgress]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextSlide();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevSlide();
      } else if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        setActiveSlideIndex(0);
      } else if ((e.key === 'g' || e.key === 'G') && !isEmbedMode()) {
        e.preventDefault();
        toggleSafeZone();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nextSlide, prevSlide, togglePlay, setActiveSlideIndex, toggleSafeZone]);

  const handlePointerDown = () => {
    wasHoldRef.current = false;
    wasPlayingBeforeHoldRef.current = isPlaying;

    holdTimerRef.current = window.setTimeout(() => {
      wasHoldRef.current = true;
      setIsPlaying(false);
    }, 180);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    clearHoldTimer();

    if (wasHoldRef.current) {
      setIsPlaying(wasPlayingBeforeHoldRef.current);
      wasHoldRef.current = false;
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    if (clickX < rect.width * 0.3) {
      prevSlide();
    } else {
      nextSlide();
    }
  };

  const handlePointerLeave = () => {
    clearHoldTimer();
    if (wasHoldRef.current) {
      setIsPlaying(wasPlayingBeforeHoldRef.current);
      wasHoldRef.current = false;
    }
  };

  if (!activeSlide) return null;

  const embedMode = isEmbedMode();
  const slideNum = String(activeSlideIndex + 1).padStart(2, '0');
  const totalNum = String(project.slides.length).padStart(2, '0');

  return (
    <div className="studio-stage relative flex flex-1 items-center justify-center overflow-hidden p-3 sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-colors duration-500"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${theme.accent}14 0%, transparent 62%)`,
        }}
      />

      {!embedMode && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-4 left-5 hidden items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500 xl:flex"
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: theme.accent }}
            />
            <span>9:16 STAGE · {theme.name}</span>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-4 left-5 hidden font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500 tabular-nums xl:flex"
          >
            SLIDE {slideNum}/{totalNum} · {activeSlide.type}
          </div>
        </>
      )}

      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        className="relative z-10 aspect-[9/16] h-full max-h-[80dvh] w-auto min-w-0 max-w-full cursor-pointer select-none overflow-hidden rounded-[2rem] border border-white/15 ring-1 ring-white/[0.06] shadow-2xl"
      >
        <BackgroundMesh theme={theme} slideIndex={activeSlideIndex} beatPulse={beatPulse} />

        {/* Top progress bars */}
        <div className="absolute inset-x-4 top-2 z-20 flex gap-1.5">
          {project.slides.map((slide, idx) => {
            let fill = 0;
            if (idx < activeSlideIndex) fill = 1;
            else if (idx === activeSlideIndex) fill = progress;

            return (
              <button
                key={slide.id}
                type="button"
                aria-label={`${t.goToSlide} ${idx + 1}`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveSlideIndex(idx);
                }}
                className="group flex min-h-11 flex-1 items-center py-1"
              >
                <span className="block h-1 w-full overflow-hidden rounded-full bg-white/20 transition-all group-hover:h-1.5">
                  <span
                    className="block h-full rounded-full transition-none"
                    style={{
                      width: `${Math.min(100, Math.max(0, fill * 100))}%`,
                      backgroundColor: theme.accent,
                    }}
                  />
                </span>
              </button>
            );
          })}
        </div>

        {/* Top HUD: slide counter + paused badge */}
        <div className="pointer-events-none absolute left-4 top-14 z-20 flex items-center gap-2">
          <span className="whitespace-nowrap rounded-full bg-black/30 px-2.5 py-1 text-[11px] font-semibold text-white/80 backdrop-blur-md">
            {activeSlideIndex + 1} / {project.slides.length}
          </span>
          {!isPlaying && (
            <span className="whitespace-nowrap rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-medium text-white/75 backdrop-blur-md">
              {t.paused}
            </span>
          )}
        </div>

        {/* Sound + Play/Pause + Inline Edit controls */}
        <div className="absolute right-4 top-14 z-20 flex items-center gap-2">
          {!embed && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                if (!inlineEditOpen && isPlaying) setIsPlaying(false);
                setInlineEditOpen((v) => !v);
              }}
              aria-label={locale === 'tr' ? 'Satır içi düzenle' : 'Inline edit'}
              className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md transition sm:h-9 sm:w-9 ${
                inlineEditOpen
                  ? 'bg-lime-300 text-black'
                  : 'bg-black/30 text-white/80 hover:bg-black/50'
              }`}
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              if (!soundEnabled) unlockAudioContext();
              toggleSound();
            }}
            aria-label={soundEnabled ? t.mute : t.unmute}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-black/30 text-white/80 backdrop-blur-md transition hover:bg-black/50 sm:h-9 sm:w-9"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            aria-label={isPlaying ? t.pause : t.play}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-black/30 text-white/80 backdrop-blur-md transition hover:bg-black/50 sm:h-9 sm:w-9"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
        </div>

        <SlideRenderer slide={activeSlide} theme={theme} locale={locale} shareSafe={shareSafeMode} />

        {inlineEditOpen && !embed && activeSlide && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-4 bottom-4 z-30 space-y-2 rounded-2xl border border-white/15 bg-zinc-950/90 p-3.5 backdrop-blur-md"
          >
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              <span>{locale === 'tr' ? 'Hızlı Metin Düzenle' : 'Inline Edit'}</span>
              <button
                type="button"
                onClick={() => setInlineEditOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {'title' in activeSlide && (
              <input
                type="text"
                value={activeSlide.title}
                onChange={(e) =>
                  updateSlide(activeSlideIndex, { ...activeSlide, title: e.target.value })
                }
                className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-white outline-none focus:border-lime-300"
              />
            )}
            {'question' in activeSlide && (
              <input
                type="text"
                value={activeSlide.question}
                onChange={(e) =>
                  updateSlide(activeSlideIndex, { ...activeSlide, question: e.target.value })
                }
                className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-white outline-none focus:border-lime-300"
              />
            )}
            {'label' in activeSlide && (
              <input
                type="text"
                value={activeSlide.label}
                onChange={(e) =>
                  updateSlide(activeSlideIndex, { ...activeSlide, label: e.target.value })
                }
                className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-white outline-none focus:border-lime-300"
              />
            )}
          </div>
        )}

        <SafeZoneOverlay mode={safeZoneMode} />

        {project.brandKit && (
          <div className="pointer-events-none absolute bottom-3.5 right-4 z-20 flex max-w-[45%] items-center gap-1.5 rounded-full bg-black/35 px-2.5 py-1">
            {project.brandKit.logoUrl && (
              <img
                src={project.brandKit.logoUrl}
                alt={project.brandKit.name}
                className="h-3.5 w-3.5 shrink-0 rounded-full object-cover"
              />
            )}
            <span className="truncate text-[10px] font-semibold text-white/75">
              {project.brandKit.name}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
