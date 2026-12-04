import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { SparklineSlide as SparklineSlideData } from '../../schema/wrap.schema';
import type { ThemeConfig } from '../../schema/themes';
import { computeSparklineLayout } from '../charts/chartGeometry';

interface SparklineSlideProps {
  slide: SparklineSlideData;
  theme: ThemeConfig;
}

export function SparklineSlide({ slide, theme }: SparklineSlideProps) {
  const reduced = useReducedMotion();
  const gradId = useId();

  const layout = computeSparklineLayout(
    slide.points,
    { x: 20, y: 24, width: 800, height: 240 },
    slide.smooth
  );
  const peakPoint = layout.coords[layout.peakIndex];

  return (
    <div className="flex h-full flex-col justify-between px-6 pt-20 pb-8">
      <div>
        {slide.kicker && (
          <p
            className="text-[11px] font-bold uppercase tracking-[0.22em]"
            style={{ color: theme.textMuted }}
          >
            {slide.kicker}
          </p>
        )}
        <h2
          className="mt-2 text-2xl font-black leading-tight tracking-tight"
          style={{ color: theme.textPrimary, fontFamily: theme.fontDisplay }}
        >
          {slide.title}
        </h2>
      </div>

      <div
        className="my-auto rounded-3xl border p-5 backdrop-blur-md"
        style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
      >
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span
              className="text-4xl font-black tracking-tight"
              style={{ color: theme.accent, fontFamily: theme.fontDisplay }}
            >
              {slide.headlineValue}
            </span>
            {slide.unit && (
              <span className="text-xs font-bold uppercase" style={{ color: theme.textMuted }}>
                {slide.unit}
              </span>
            )}
          </div>
          {slide.deltaBadge && (
            <span
              className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
              style={{ backgroundColor: theme.accent, color: theme.accentText }}
            >
              {slide.deltaBadge}
            </span>
          )}
        </div>

        <svg
          viewBox="0 0 840 296"
          className="mt-4 w-full"
          role="img"
          aria-label={slide.title}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={theme.accent} stopOpacity="0.35" />
              <stop offset="100%" stopColor={theme.accent} stopOpacity="0" />
            </linearGradient>
          </defs>

          {slide.fillArea && layout.areaPath && (
            <motion.path
              d={layout.areaPath}
              fill={`url(#${gradId})`}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduced ? 0 : 0.6 }}
            />
          )}

          {layout.linePath && (
            <motion.path
              d={layout.linePath}
              fill="none"
              stroke={theme.accent}
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: reduced ? 0 : 1.0, ease: 'easeOut' }}
            />
          )}

          {peakPoint && (
            <motion.circle
              cx={peakPoint.x}
              cy={peakPoint.y}
              r={9}
              fill={theme.textPrimary}
              stroke={theme.accent}
              strokeWidth={4}
              initial={reduced ? false : { scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: reduced ? 0 : 0.85, duration: reduced ? 0 : 0.25 }}
            />
          )}
        </svg>

        <div
          className="mt-2 flex items-center justify-between text-[11px] font-medium"
          style={{ color: theme.textMuted }}
        >
          <span>{slide.startLabel}</span>
          {slide.peakLabel && (
            <span className="font-bold" style={{ color: theme.textPrimary }}>
              {slide.peakLabel}
            </span>
          )}
          <span>{slide.endLabel}</span>
        </div>
      </div>

      <div />
    </div>
  );
}
