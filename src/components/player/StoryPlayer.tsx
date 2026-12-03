import { useEffect, useRef } from 'react';
import { Pause, Play } from 'lucide-react';
import { THEMES } from '../../schema/themes';
import { useWrapStore } from '../../store/useWrapStore';
import { BackgroundMesh } from '../../engine/BackgroundMesh';
import { SlideRenderer } from '../../engine/scenes/SlideRenderer';

export function StoryPlayer() {
  const {
    project,
    activeSlideIndex,
    isPlaying,
    progress,
    setProgress,
    nextSlide,
    prevSlide,
    setIsPlaying,
    togglePlay,
  } = useWrapStore();

  const theme = THEMES[project.themeId];
  const activeSlide = project.slides[activeSlideIndex] ?? project.slides[0];

  const holdTimerRef = useRef<number | null>(null);
  const wasHoldRef = useRef(false);
  const wasPlayingBeforeHoldRef = useRef(true);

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
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nextSlide, prevSlide, togglePlay]);

  const handlePointerDown = () => {
    wasHoldRef.current = false;
    wasPlayingBeforeHoldRef.current = isPlaying;

    holdTimerRef.current = window.setTimeout(() => {
      wasHoldRef.current = true;
      setIsPlaying(false);
    }, 180);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (holdTimerRef.current !== null) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }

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
    if (holdTimerRef.current !== null) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (wasHoldRef.current) {
      setIsPlaying(wasPlayingBeforeHoldRef.current);
      wasHoldRef.current = false;
    }
  };

  if (!activeSlide) return null;

  return (
    <div className="flex flex-1 items-center justify-center p-3 sm:p-6">
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        className="relative aspect-[9/16] h-full max-h-[82vh] w-auto max-w-full cursor-pointer select-none overflow-hidden rounded-[2rem] border border-white/15 shadow-2xl"
      >
        <BackgroundMesh theme={theme} slideIndex={activeSlideIndex} />

        {/* Top progress bars */}
        <div className="absolute inset-x-4 top-4 z-20 flex gap-1.5">
          {project.slides.map((slide, idx) => {
            let fill = 0;
            if (idx < activeSlideIndex) fill = 1;
            else if (idx === activeSlideIndex) fill = progress;

            return (
              <div
                key={slide.id}
                className="h-1 flex-1 overflow-hidden rounded-full bg-white/20"
              >
                <div
                  className="h-full rounded-full transition-none"
                  style={{
                    width: `${Math.min(100, Math.max(0, fill * 100))}%`,
                    backgroundColor: theme.accent,
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Play/Pause indicator */}
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            togglePlay();
          }}
          aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
          className="absolute right-4 top-8 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-black/30 text-white/80 backdrop-blur-md transition hover:bg-black/50"
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>

        <SlideRenderer slide={activeSlide} theme={theme} />
      </div>
    </div>
  );
}
