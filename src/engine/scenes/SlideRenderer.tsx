import { AnimatePresence, motion } from 'framer-motion';
import type { Slide } from '../../schema/wrap.schema';
import type { ThemeConfig } from '../../schema/themes';
import type { Locale } from '../../i18n/translations';
import { HeroSlide } from './HeroSlide';
import { BigStatSlide } from './BigStatSlide';
import { TopListSlide } from './TopListSlide';
import { PersonaSlide } from './PersonaSlide';
import { SummarySlide } from './SummarySlide';
import { ComparisonSlide } from './ComparisonSlide';
import { HeatmapSlide } from './HeatmapSlide';
import { SparklineSlide } from './SparklineSlide';
import { QuizSlide } from './QuizSlide';

interface SlideRendererProps {
  slide: Slide;
  theme: ThemeConfig;
  locale?: Locale;
  shareSafe?: boolean;
}

function renderScene(slide: Slide, theme: ThemeConfig, locale: Locale, shareSafe: boolean) {
  switch (slide.type) {
    case 'hero':
      return <HeroSlide slide={slide} theme={theme} locale={locale} />;
    case 'big-stat':
      return <BigStatSlide slide={slide} theme={theme} locale={locale} />;
    case 'top-list':
      return <TopListSlide slide={slide} theme={theme} />;
    case 'persona':
      return <PersonaSlide slide={slide} theme={theme} />;
    case 'summary':
      return <SummarySlide slide={slide} theme={theme} locale={locale} shareSafe={shareSafe} />;
    case 'comparison':
      return <ComparisonSlide slide={slide} theme={theme} />;
    case 'heatmap':
      return <HeatmapSlide slide={slide} theme={theme} />;
    case 'sparkline':
      return <SparklineSlide slide={slide} theme={theme} />;
    case 'quiz':
      return <QuizSlide slide={slide} theme={theme} locale={locale} />;
  }
}

export function SlideRenderer({ slide, theme, locale = 'tr', shareSafe = false }: SlideRendererProps) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={slide.id}
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.02 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="relative z-10 h-full w-full"
      >
        {renderScene(slide, theme, locale, shareSafe)}
      </motion.div>
    </AnimatePresence>
  );
}
