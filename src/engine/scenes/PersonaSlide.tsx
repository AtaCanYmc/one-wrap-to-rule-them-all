import { motion } from 'framer-motion';
import type { PersonaSlide as PersonaSlideType } from '../../schema/wrap.schema';
import type { ThemeConfig } from '../../schema/themes';

interface Props {
  slide: PersonaSlideType;
  theme: ThemeConfig;
}

export function PersonaSlide({ slide, theme }: Props) {
  const monogram =
    slide.code ||
    slide.archetype
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('');

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden px-7 pt-20 pb-8">
      {monogram && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -right-4 top-24 select-none text-[7.5rem] font-black leading-none tracking-tighter opacity-[0.045] ${theme.fontDisplay}`}
          style={{ color: theme.textPrimary }}
        >
          {monogram}
        </div>
      )}

      <div>
        {slide.kicker && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-[11px] font-bold uppercase tracking-[0.22em]"
            style={{ color: theme.textMuted }}
          >
            {slide.kicker}
          </motion.span>
        )}
      </div>

      <div className="my-auto space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <motion.div
            initial={{ opacity: 0, scale: 0.85, rotate: -3 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="inline-block rounded-xl px-3.5 py-1.5 text-xs font-black uppercase tracking-widest shadow-sm"
            style={{ backgroundColor: theme.accent, color: theme.accentText }}
          >
            {slide.archetype}
          </motion.div>

          {slide.code && (
            <motion.span
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.08, duration: 0.4 }}
              className="rounded-xl border px-3 py-1.5 font-mono text-xs font-black tracking-[0.22em]"
              style={{
                backgroundColor: theme.cardBg,
                borderColor: theme.cardBorder,
                color: theme.textPrimary,
              }}
            >
              {slide.code}
            </motion.span>
          )}
        </div>

        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.5 }}
          className={`min-w-0 text-3xl font-black leading-[1.02] tracking-[-0.03em] [overflow-wrap:anywhere] sm:text-4xl ${theme.fontDisplay}`}
          style={{ color: theme.textPrimary }}
        >
          {slide.title}
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`text-sm leading-relaxed ${theme.fontBody}`}
          style={{ color: theme.textMuted }}
        >
          {slide.description}
        </motion.p>

        {slide.traitScores && slide.traitScores.length > 0 && (
          <div className="space-y-2 pt-1">
            {slide.traitScores.map((item, idx) => (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span style={{ color: theme.textPrimary }}>{item.label}</span>
                  <span className="tabular-nums" style={{ color: theme.accent }}>
                    {Math.round(item.score)}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: Math.max(0.05, item.score / 100) }}
                    transition={{
                      duration: 0.55,
                      delay: 0.25 + idx * 0.08,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{ transformOrigin: 'left', backgroundColor: theme.accent }}
                    className="h-full w-full rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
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
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: theme.cardBg,
              borderColor: theme.cardBorder,
              color: theme.textPrimary,
            }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: theme.accent }}
            />
            {trait}
          </span>
        ))}
      </motion.div>
    </div>
  );
}
