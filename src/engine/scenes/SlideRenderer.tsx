import { AnimatePresence, motion } from 'framer-motion';
import type { Slide } from '../../schema/wrap.schema';
import type { ThemeConfig } from '../../schema/themes';
import { HeroSlide } from './HeroSlide';
import { BigStatSlide } from './BigStatSlide';
import { TopListSlide } from './TopListSlide';
import { PersonaSlide } from './PersonaSlide';
import { SummarySlide } from './SummarySlide';

interface SlideRendererProps {
  slide: Slide;
  theme: ThemeConfig;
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
        {slide.type === 'hero' && <HeroSlide slide={slide} theme={theme} />}
        {slide.type === 'big-stat' && <BigStatSlide slide={slide} theme={theme} />}
        {slide.type === 'top-list' && <TopListSlide slide={slide} theme={theme} />}
        {slide.type === 'persona' && <PersonaSlide slide={slide} theme={theme} />}
        {slide.type === 'summary' && <SummarySlide slide={slide} theme={theme} />}
      </motion.div>
    </AnimatePresence>
  );
}
