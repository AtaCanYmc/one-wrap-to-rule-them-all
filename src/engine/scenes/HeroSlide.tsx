import { motion } from 'framer-motion';
import type { HeroSlide as HeroSlideType } from '../../schema/wrap.schema';
import type { ThemeConfig } from '../../schema/themes';
import { TRANSLATIONS, type Locale } from '../../i18n/translations';

interface Props {
  slide: HeroSlideType;
  theme: ThemeConfig;
  locale?: Locale;
}

export function HeroSlide({ slide, theme, locale = 'tr' }: Props) {
  return (
    <div className="flex h-full flex-col justify-between px-7 py-14">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="flex items-center justify-between"
      >
        {slide.kicker && (
          <span
            className="text-[11px] font-semibold uppercase tracking-[0.22em]"
            style={{ color: theme.textMuted }}
          >
            {slide.kicker}
          </span>
        )}
        <span
          className="rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
          style={{ backgroundColor: theme.accent, color: theme.accentText }}
        >
          {slide.badge}
        </span>
      </motion.div>

      <div className="my-auto space-y-5">
        <motion.h1
          initial={{ opacity: 0, y: 28, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className={`min-w-0 text-[clamp(1.75rem,7vw,2.5rem)] leading-[1.06] [overflow-wrap:anywhere] ${theme.fontDisplay}`}
          style={{ color: theme.textPrimary }}
        >
          {slide.title}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.18 }}
          className={`text-base leading-relaxed ${theme.fontBody}`}
          style={{ color: theme.textMuted }}
        >
          {slide.subtitle}
        </motion.p>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="flex items-center gap-2 text-xs font-medium"
        style={{ color: theme.accent }}
      >
        <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: theme.accent }} />
        <span>{TRANSLATIONS[locale].tapToContinue}</span>
      </motion.div>
    </div>
  );
}
