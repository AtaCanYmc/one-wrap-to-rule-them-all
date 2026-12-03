import { AnimatePresence, motion } from 'framer-motion';
import type { Slide } from '../../schema/wrap.schema';
import type { ThemeConfig } from '../../schema/themes';
import { HeroSlide } from './HeroSlide';
import { BigStatSlide } from './BigStatSlide';
import { TopListSlide } from './TopListSlide';
import { PersonaSlide } from './PersonaSlide';
import { SummarySlide } from './SummarySlide';
import { ComparisonSlide } from './ComparisonSlide';

interface SlideRendererProps {
  slide: Slide;
  theme: ThemeConfig;
}

function renderScene(slide: Slide, theme: ThemeConfig) {
  switch (slide.type) {
    case 'hero':
      return <HeroSlide slide={slide} theme={theme} />;
    case 'big-stat':
      return <BigStatSlide slide={slide} theme={theme} />;
    case 'top-list':
      return <TopListSlide slide={slide} theme={theme} />;
    case 'persona':
      return <PersonaSlide slide={slide} theme={theme} />;
    case 'summary':
      return <SummarySlide slide={slide} theme={theme} />;
    case 'comparison':
      return <ComparisonSlide slide={slide} theme={theme} />;
  }
}

export function SlideRenderer({ slide, theme }: SlideRendererProps) {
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
        {renderScene(slide, theme)}
      </motion.div>
    </AnimatePresence>
  );
}
