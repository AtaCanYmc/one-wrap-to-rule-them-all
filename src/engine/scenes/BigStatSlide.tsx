import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { BigStatSlide as BigStatSlideType } from '../../schema/wrap.schema';
import type { ThemeConfig } from '../../schema/themes';
import type { Locale } from '../../i18n/translations';

interface Props {
  slide: BigStatSlideType;
  theme: ThemeConfig;
  locale?: Locale;
}

export function BigStatSlide({ slide, theme, locale = 'tr' }: Props) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const duration = 900;
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayValue(Math.round(slide.value * eased));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [slide.value]);

  return (
    <div className="flex h-full flex-col justify-between px-7 py-14">
      <div>
        {slide.kicker && (
          <motion.span
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-[11px] font-semibold uppercase tracking-[0.22em]"
            style={{ color: theme.textMuted }}
          >
            {slide.kicker}
          </motion.span>
        )}
      </div>

      <div className="my-auto space-y-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="flex min-w-0 flex-wrap items-baseline gap-3"
        >
          <span
            className={`text-[clamp(3rem,14vw,4.5rem)] leading-none [overflow-wrap:anywhere] ${theme.fontDisplay}`}
            style={{ color: theme.accent }}
          >
            {displayValue.toLocaleString(locale)}
          </span>
          <span
            className={`text-2xl font-bold uppercase tracking-wide ${theme.fontBody}`}
            style={{ color: theme.textPrimary }}
          >
            {slide.unit}
          </span>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`text-xl font-semibold leading-snug ${theme.fontBody}`}
          style={{ color: theme.textPrimary }}
        >
          {slide.label}
        </motion.p>
      </div>

      {slide.comparison ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="rounded-2xl border p-4 text-sm leading-relaxed"
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.cardBorder,
            color: theme.textMuted,
          }}
        >
          {slide.comparison}
        </motion.div>
      ) : (
        <div />
      )}
    </div>
  );
}
