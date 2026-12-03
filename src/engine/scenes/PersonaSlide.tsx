import { motion } from 'framer-motion';
import type { PersonaSlide as PersonaSlideType } from '../../schema/wrap.schema';
import type { ThemeConfig } from '../../schema/themes';

interface Props {
  slide: PersonaSlideType;
  theme: ThemeConfig;
}

export function PersonaSlide({ slide, theme }: Props) {
  return (
    <div className="flex h-full flex-col justify-between px-7 py-14">
      <div>
        {slide.kicker && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-[11px] font-semibold uppercase tracking-[0.22em]"
            style={{ color: theme.textMuted }}
          >
            {slide.kicker}
          </motion.span>
        )}
      </div>

      <div className="my-auto space-y-5">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45 }}
          className="inline-block rounded-xl px-3.5 py-1.5 text-xs font-black uppercase tracking-widest"
          style={{ backgroundColor: theme.accent, color: theme.accentText }}
        >
          {slide.archetype}
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.5 }}
          className={`min-w-0 text-3xl leading-tight [overflow-wrap:anywhere] sm:text-4xl ${theme.fontDisplay}`}
          style={{ color: theme.textPrimary }}
        >
          {slide.title}
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.22 }}
          className={`text-sm leading-relaxed ${theme.fontBody}`}
          style={{ color: theme.textMuted }}
        >
          {slide.description}
        </motion.p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.32 }}
        className="flex flex-wrap gap-2"
      >
        {slide.traits.map((trait) => (
          <span
            key={trait}
            className="rounded-full border px-3 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: theme.cardBg,
              borderColor: theme.cardBorder,
              color: theme.textPrimary,
            }}
          >
            {trait}
          </span>
        ))}
      </motion.div>
    </div>
  );
}
