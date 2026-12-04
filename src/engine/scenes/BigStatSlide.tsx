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
    <div className="relative flex h-full flex-col justify-between overflow-hidden px-7 pt-20 pb-8">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-4 top-1/3 select-none text-[7.5rem] font-black leading-none tracking-tighter tabular-nums opacity-[0.045] ${theme.fontDisplay}`}
        style={{ color: theme.textPrimary }}
      >
        {slide.value.toLocaleString(locale)}
      </div>

      <div>
        {slide.kicker && (
          <motion.span
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-[11px] font-bold uppercase tracking-[0.22em]"
            style={{ color: theme.textMuted }}
          >
            {slide.kicker}
          </motion.span>
        )}
      </div>

      <div className="my-auto space-y-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.86 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="flex min-w-0 flex-wrap items-baseline gap-3"
        >
          <span
            className={`text-[clamp(3.4rem,15vw,5rem)] font-black leading-[0.88] tracking-[-0.04em] tabular-nums [overflow-wrap:anywhere] ${theme.fontDisplay}`}
            style={{ color: theme.accent }}
          >
            {displayValue.toLocaleString(locale)}
          </span>
          <span
            className={`text-xl font-extrabold uppercase tracking-wider ${theme.fontBody}`}
            style={{ color: theme.textPrimary }}
          >
            {slide.unit}
          </span>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`text-xl font-bold leading-snug tracking-tight ${theme.fontBody}`}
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
          className="rounded-2xl border border-l-[3px] p-4 text-sm leading-relaxed"
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.cardBorder,
            borderLeftColor: theme.accent,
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
