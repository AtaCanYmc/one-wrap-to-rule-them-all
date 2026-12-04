import { motion } from 'framer-motion';
import type { TopListSlide as TopListSlideType } from '../../schema/wrap.schema';
import type { ThemeConfig } from '../../schema/themes';

interface Props {
  slide: TopListSlideType;
  theme: ThemeConfig;
}

const RANK_RATIOS = [1, 0.78, 0.62, 0.48, 0.36];

function parseMetricMagnitude(metric: string, idx: number): number {
  const match = metric.replace(/,/g, '').match(/[\d.]+/);
  if (!match) return RANK_RATIOS[idx] ?? 0.3;
  const val = Number(match[0]);
  return Number.isFinite(val) && val > 0 ? val : (RANK_RATIOS[idx] ?? 0.3);
}

export function TopListSlide({ slide, theme }: Props) {
  const magnitudes = slide.items.map((item, idx) => parseMetricMagnitude(item.metric, idx));
  const maxMagnitude = Math.max(...magnitudes, 1);

  return (
    <div className="flex h-full flex-col justify-between px-6 pt-20 pb-8">
      <div className="space-y-2">
        {slide.kicker && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="block text-[11px] font-bold uppercase tracking-[0.22em]"
            style={{ color: theme.textMuted }}
          >
            {slide.kicker}
          </motion.span>
        )}
        <motion.h2
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className={`min-w-0 text-2xl font-black leading-tight tracking-tight [overflow-wrap:anywhere] ${theme.fontDisplay}`}
          style={{ color: theme.textPrimary }}
        >
          {slide.title}
        </motion.h2>
      </div>

      <div className="my-auto space-y-2.5">
        {slide.items.map((item, idx) => {
          const isTop = idx === 0;
          const ratio = Math.max(0.14, magnitudes[idx] / maxMagnitude);
          return (
            <motion.div
              key={`${item.rank}-${item.title}`}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.08 + idx * 0.08, duration: 0.4 }}
              className="rounded-2xl border px-4 py-3"
              style={{
                backgroundColor: theme.cardBg,
                borderColor: isTop ? theme.accent : theme.cardBorder,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black tabular-nums"
                    style={{
                      backgroundColor: isTop ? theme.accent : 'rgba(255,255,255,0.1)',
                      color: isTop ? theme.accentText : theme.textPrimary,
                    }}
                  >
                    {item.rank}
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`truncate ${isTop ? 'text-[15px] font-black' : 'text-sm font-bold'}`}
                      style={{ color: theme.textPrimary }}
                    >
                      {item.title}
                    </div>
                    {item.subtext && (
                      <div
                        className="truncate text-[11px]"
                        style={{ color: theme.textMuted }}
                      >
                        {item.subtext}
                      </div>
                    )}
                  </div>
                </div>

                <span
                  className="ml-2 shrink-0 text-sm font-black tabular-nums"
                  style={{ color: theme.accent }}
                >
                  {item.metric}
                </span>
              </div>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: ratio }}
                  transition={{ duration: 0.55, delay: 0.18 + idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    transformOrigin: 'left',
                    backgroundColor: isTop ? theme.accent : theme.textMuted,
                  }}
                  className="h-full w-full rounded-full"
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      <div />
    </div>
  );
}
