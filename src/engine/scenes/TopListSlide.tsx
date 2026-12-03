import { motion } from 'framer-motion';
import type { TopListSlide as TopListSlideType } from '../../schema/wrap.schema';
import type { ThemeConfig } from '../../schema/themes';

interface Props {
  slide: TopListSlideType;
  theme: ThemeConfig;
}

export function TopListSlide({ slide, theme }: Props) {
  return (
    <div className="flex h-full flex-col justify-between px-6 py-14">
      <div className="space-y-2">
        {slide.kicker && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="block text-[11px] font-semibold uppercase tracking-[0.22em]"
            style={{ color: theme.textMuted }}
          >
            {slide.kicker}
          </motion.span>
        )}
        <motion.h2
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className={`min-w-0 text-2xl leading-tight [overflow-wrap:anywhere] ${theme.fontDisplay}`}
          style={{ color: theme.textPrimary }}
        >
          {slide.title}
        </motion.h2>
      </div>

      <div className="my-auto space-y-2.5">
        {slide.items.map((item, idx) => (
          <motion.div
            key={`${item.rank}-${item.title}`}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + idx * 0.09, duration: 0.4 }}
            className="flex items-center justify-between rounded-2xl border px-4 py-3"
            style={{
              backgroundColor: theme.cardBg,
              borderColor: theme.cardBorder,
            }}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black"
                style={{
                  backgroundColor: idx === 0 ? theme.accent : 'rgba(255,255,255,0.1)',
                  color: idx === 0 ? theme.accentText : theme.textPrimary,
                }}
              >
                {item.rank}
              </span>
              <div className="min-w-0">
                <div
                  className="truncate text-sm font-bold"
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
              className="ml-3 shrink-0 text-sm font-extrabold"
              style={{ color: theme.accent }}
            >
              {item.metric}
            </span>
          </motion.div>
        ))}
      </div>

      <div />
    </div>
  );
}
