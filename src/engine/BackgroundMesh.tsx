import { motion } from 'framer-motion';
import type { ThemeConfig } from '../schema/themes';

interface BackgroundMeshProps {
  theme: ThemeConfig;
  slideIndex: number;
}

export function BackgroundMesh({ theme, slideIndex }: BackgroundMeshProps) {
  const [c1, c2, c3] = theme.meshColors;
  const shift = (slideIndex % 3) * 12;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ backgroundColor: theme.bgBase }}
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
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />
    </div>
  );
}
