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
    <div className="relative flex h-full flex-col justify-between overflow-hidden px-7 pt-20 pb-8">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-4 top-24 select-none text-[5.5rem] font-black uppercase leading-none tracking-tighter opacity-[0.05] ${theme.fontDisplay}`}
        style={{ color: theme.textPrimary }}
      >
        {slide.badge}
      </div>

      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="flex items-center justify-between gap-2"
      >
        {slide.kicker && (
          <span
            className="text-[11px] font-bold uppercase tracking-[0.22em]"
            style={{ color: theme.textMuted }}
          >
            {slide.kicker}
          </span>
        )}
        <motion.span
          initial={{ opacity: 0, scale: 0.75, rotate: -4 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider shadow-sm"
          style={{ backgroundColor: theme.accent, color: theme.accentText }}
        >
          {slide.badge}
        </motion.span>
      </motion.div>

      <div className="my-auto space-y-5">
        <motion.h1
          initial={{ opacity: 0, y: 28, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className={`min-w-0 text-[clamp(2rem,8.5vw,3rem)] font-black leading-[0.98] tracking-[-0.035em] [overflow-wrap:anywhere] ${theme.fontDisplay}`}
          style={{ color: theme.textPrimary }}
        >
          {slide.title}
        </motion.h1>

        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.45, delay: 0.16, ease: 'easeOut' }}
          style={{ transformOrigin: 'left', backgroundColor: theme.accent }}
          className="h-1 w-12 rounded-full"
        />

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.22 }}
          className={`text-[15px] leading-relaxed ${theme.fontBody}`}
          style={{ color: theme.textMuted }}
        >
          {slide.subtitle}
        </motion.p>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="flex items-center gap-2 text-xs font-semibold"
        style={{ color: theme.accent }}
      >
        <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: theme.accent }} />
        <span>{TRANSLATIONS[locale].tapToContinue}</span>
      </motion.div>
    </div>
  );
}
