import { motion } from 'framer-motion';
import type { ComparisonSlide as ComparisonSlideType } from '../../schema/wrap.schema';
import type { ThemeConfig } from '../../schema/themes';

interface Props {
  slide: ComparisonSlideType;
  theme: ThemeConfig;
}

export function ComparisonSlide({ slide, theme }: Props) {
  const afterWins = slide.afterPercent >= slide.beforePercent;
  const rows = [
    {
      label: slide.beforeLabel,
      value: slide.beforeValue,
      percent: slide.beforePercent,
      highlight: !afterWins,
    },
    {
      label: slide.afterLabel,
      value: slide.afterValue,
      percent: slide.afterPercent,
      highlight: afterWins,
    },
  ];

  return (
    <div className="flex h-full flex-col justify-between px-6 pt-20 pb-8">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          {slide.kicker ? (
            <span
              className="text-[11px] font-bold uppercase tracking-[0.22em]"
              style={{ color: theme.textMuted }}
            >
              {slide.kicker}
            </span>
          ) : (
            <span />
          )}
          <motion.span
            initial={{ opacity: 0, scale: 0.8, rotate: -3 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="whitespace-nowrap rounded-full px-3 py-1 text-xs font-black shadow-sm"
            style={{ backgroundColor: theme.accent, color: theme.accentText }}
          >
            {slide.deltaLabel}
          </motion.span>
        </div>

        <motion.h2
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className={`min-w-0 text-2xl font-black leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-3xl ${theme.fontDisplay}`}
          style={{ color: theme.textPrimary }}
        >
          {slide.title}
        </motion.h2>
      </div>

      <div className="my-auto space-y-4">
        {rows.map((row, idx) => (
          <motion.div
            key={row.label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 + idx * 0.12 }}
            className="rounded-2xl border p-4"
            style={{
              backgroundColor: theme.cardBg,
              borderColor: row.highlight ? theme.accent : theme.cardBorder,
            }}
          >
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <span
                className="min-w-0 truncate text-xs font-bold uppercase tracking-wider"
                style={{ color: theme.textMuted }}
              >
                {row.label}
              </span>
              <span
                className={`shrink-0 text-2xl font-black tabular-nums sm:text-3xl ${theme.fontDisplay}`}
                style={{ color: row.highlight ? theme.accent : theme.textPrimary }}
              >
                {row.value}
              </span>
            </div>

            <div className="h-3.5 w-full overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: Math.max(0.04, row.percent / 100) }}
                transition={{ duration: 0.65, delay: 0.2 + idx * 0.14, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  transformOrigin: 'left',
                  backgroundColor: row.highlight ? theme.accent : theme.textMuted,
                }}
                className="h-full w-full rounded-full"
              />
            </div>
          </motion.div>
        ))}
      </div>

      {slide.footnote ? (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="rounded-2xl border p-3.5 text-xs leading-relaxed"
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.cardBorder,
            color: theme.textMuted,
          }}
        >
          {slide.footnote}
        </motion.p>
      ) : (
        <div />
      )}
    </div>
  );
}
