import { motion, useReducedMotion } from 'framer-motion';
import type { HeatmapSlide as HeatmapSlideData } from '../../schema/wrap.schema';
import type { ThemeConfig } from '../../schema/themes';
import { computeHeatmapLayout, HEATMAP_LEVEL_ALPHAS } from '../charts/chartGeometry';

interface HeatmapSlideProps {
  slide: HeatmapSlideData;
  theme: ThemeConfig;
}

export function HeatmapSlide({ slide, theme }: HeatmapSlideProps) {
  const reduced = useReducedMotion();
  const layout = computeHeatmapLayout(slide.columns, slide.rows, slide.levels, {
    x: 16,
    y: 16,
    width: 808,
    height: 360,
  });

  const peakCell =
    slide.peakCell !== undefined
      ? layout.cells.find((c) => c.index === slide.peakCell?.index)
      : undefined;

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
        {slide.subtitle && (
          <p className="mt-1.5 text-xs leading-relaxed" style={{ color: theme.textMuted }}>
            {slide.subtitle}
          </p>
        )}
      </div>

      <div
        className="my-auto rounded-3xl border p-4 backdrop-blur-md"
        style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
      >
        <svg
          viewBox="0 0 840 392"
          className="w-full"
          role="img"
          aria-label={slide.title}
        >
          {layout.cells.map((cell) => {
            const isZero = cell.level === 0;
            const fill = isZero ? 'rgba(255,255,255,0.06)' : theme.accent;
            const fillOpacity = isZero ? 1 : HEATMAP_LEVEL_ALPHAS[cell.level];
            return (
              <motion.rect
                key={cell.index}
                x={cell.x}
                y={cell.y}
                width={cell.size}
                height={cell.size}
                rx={cell.radius}
                fill={fill}
                fillOpacity={fillOpacity}
                initial={reduced ? false : { opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  delay: reduced ? 0 : cell.revealOrder * 0.9,
                  duration: reduced ? 0 : 0.25,
                }}
              />
            );
          })}

          {peakCell && (
            <rect
              x={peakCell.x - 2}
              y={peakCell.y - 2}
              width={peakCell.size + 4}
              height={peakCell.size + 4}
              rx={peakCell.radius + 1}
              fill="none"
              stroke={theme.textPrimary}
              strokeWidth={2.5}
            />
          )}
        </svg>

        {slide.peakCell && (
          <div className="mt-2 flex items-center justify-center">
            <span
              className="rounded-full px-3 py-1 text-[11px] font-bold"
              style={{ backgroundColor: theme.accent, color: theme.accentText }}
            >
              {slide.peakCell.label}
            </span>
          </div>
        )}

        <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px]" style={{ color: theme.textMuted }}>
          <span>{slide.legendLow}</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span
              key={lvl}
              className="inline-block h-2.5 w-2.5 rounded-[2px]"
              style={{
                backgroundColor: lvl === 0 ? 'rgba(255,255,255,0.08)' : theme.accent,
                opacity: lvl === 0 ? 1 : HEATMAP_LEVEL_ALPHAS[lvl],
              }}
            />
          ))}
          <span>{slide.legendHigh}</span>
        </div>
      </div>

      {slide.footnote ? (
        <p className="text-center text-[11px]" style={{ color: theme.textMuted }}>
          {slide.footnote}
        </p>
      ) : (
        <div />
      )}
    </div>
  );
}
