import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import type { QuizSlide as QuizSlideType } from '../../schema/wrap.schema';
import type { ThemeConfig } from '../../schema/themes';
import type { Locale } from '../../i18n/translations';
import { playQuizFeedbackSfx } from '../audio';

interface Props {
  slide: QuizSlideType;
  theme: ThemeConfig;
  locale?: Locale;
}

export function QuizSlide({ slide, theme, locale = 'tr' }: Props) {
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const isCorrect = picked === slide.correctIndex;

  const handlePick = (idx: number) => {
    if (answered) return;
    setPicked(idx);
    playQuizFeedbackSfx(idx === slide.correctIndex);
  };

  return (
    <div className="flex h-full flex-col justify-between px-6 pt-20 pb-8">
      <div className="space-y-2">
        {slide.kicker && (
          <span
            className="block text-[11px] font-bold uppercase tracking-[0.22em]"
            style={{ color: theme.textMuted }}
          >
            {slide.kicker}
          </span>
        )}
        <motion.h2
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className={`min-w-0 text-2xl font-black leading-tight tracking-tight [overflow-wrap:anywhere] ${theme.fontDisplay}`}
          style={{ color: theme.textPrimary }}
        >
          {slide.question}
        </motion.h2>
      </div>

      <div
        className="my-auto space-y-2.5"
        onPointerDown={(e) => e.stopPropagation()}
      >
        {slide.options.map((opt, idx) => {
          const isRightOption = idx === slide.correctIndex;
          const isPickedWrong = answered && picked === idx && !isRightOption;
          const highlightRight = answered && isRightOption;

          return (
            <button
              key={`${idx}-${opt}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handlePick(idx);
              }}
              className="flex min-h-12 w-full items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm font-bold transition active:scale-[0.98]"
              style={{
                backgroundColor: highlightRight ? theme.accent : theme.cardBg,
                borderColor: highlightRight
                  ? theme.accent
                  : isPickedWrong
                    ? '#f87171'
                    : theme.cardBorder,
                color: highlightRight ? theme.accentText : theme.textPrimary,
              }}
            >
              <span className="min-w-0 [overflow-wrap:anywhere]">{opt}</span>
              {highlightRight && <Check className="h-4 w-4 shrink-0" />}
              {isPickedWrong && <X className="h-4 w-4 shrink-0 text-red-400" />}
            </button>
          );
        })}
      </div>

      {answered ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border p-4"
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.accent,
          }}
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: theme.accent }}>
              {isCorrect
                ? locale === 'tr'
                  ? 'Tam isabet!'
                  : 'Nailed it!'
                : locale === 'tr'
                  ? 'Gerçek sonuç'
                  : 'Actual result'}
            </span>
            <span className={`text-lg font-black ${theme.fontDisplay}`} style={{ color: theme.textPrimary }}>
              {slide.revealValue}
            </span>
          </div>
          {slide.revealNote && (
            <p className="mt-1 text-xs leading-relaxed" style={{ color: theme.textMuted }}>
              {slide.revealNote}
            </p>
          )}
        </motion.div>
      ) : (
        <p className="text-center text-xs font-medium" style={{ color: theme.textMuted }}>
          {locale === 'tr' ? 'Tahminini seç' : 'Tap your guess'}
        </p>
      )}
    </div>
  );
}
