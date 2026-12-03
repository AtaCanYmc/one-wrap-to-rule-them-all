import { motion } from 'framer-motion';
import type { ThemeConfig } from '../schema/themes';

interface BackgroundMeshProps {
  theme: ThemeConfig;
  slideIndex: number;
  beatPulse?: number;
}

export function BackgroundMesh({ theme, slideIndex, beatPulse = 0 }: BackgroundMeshProps) {
  const [c1, c2, c3] = theme.meshColors;
  const shift = (slideIndex % 3) * 12;
  const pulseScale = beatPulse > 0 ? 1 + (beatPulse % 2) * 0.04 : 1;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden transition-transform duration-200"
      style={{ backgroundColor: theme.bgBase, transform: `scale(${pulseScale})` }}
    >
      <motion.div
        animate={{
          x: [`${-20 + shift}%`, `${10 - shift}%`, `${-20 + shift}%`],
          y: [`${-15 - shift}%`, `${12 + shift}%`, `${-15 - shift}%`],
          scale: [1, 1.18, 1],
        }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-24 -left-24 h-80 w-80 rounded-full opacity-35 blur-[80px]"
        style={{ backgroundColor: c1 }}
      />
      <motion.div
        animate={{
          x: [`${20 - shift}%`, `${-15 + shift}%`, `${20 - shift}%`],
          y: [`${20 + shift}%`, `${-10 - shift}%`, `${20 + shift}%`],
          scale: [1.1, 0.95, 1.1],
        }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -right-24 top-1/3 h-80 w-80 rounded-full opacity-35 blur-[90px]"
        style={{ backgroundColor: c2 }}
      />
      <motion.div
        animate={{
          x: [`${-10 + shift}%`, `${15 - shift}%`, `${-10 + shift}%`],
          y: [`${15 - shift}%`, `${-20 + shift}%`, `${15 - shift}%`],
        }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-24 left-1/4 h-72 w-72 rounded-full opacity-30 blur-[85px]"
        style={{ backgroundColor: c3 }}
      />
    </div>
  );
}
