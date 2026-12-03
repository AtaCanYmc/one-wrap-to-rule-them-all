import type { CustomTheme, ThemeId } from './wrap.schema';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  description: string;
  bgBase: string;
  meshColors: [string, string, string];
  accent: string;
  accentText: string;
  textPrimary: string;
  textMuted: string;
  cardBg: string;
  cardBorder: string;
  fontDisplay: string;
  fontBody: string;
  badgeStyle: string;
}

export const THEMES: Record<ThemeId, ThemeConfig> = {
  'spotify-2027-acid': {
    id: 'spotify-2027-acid',
    name: 'Acid 2027',
    description: 'Yüksek kontrastlı neon lime ve derin gece moru',
    bgBase: '#090910',
    meshColors: ['#c4ff3d', '#6d28d9', '#0ea5e9'],
    accent: '#c4ff3d',
    accentText: '#090910',
    textPrimary: '#f8fafc',
    textMuted: '#a1a1aa',
    cardBg: 'rgba(18, 18, 28, 0.72)',
    cardBorder: 'rgba(196, 255, 61, 0.28)',
    fontDisplay: 'font-sans tracking-tight font-black',
    fontBody: 'font-sans',
    badgeStyle: 'bg-[#c4ff3d] text-[#090910]',
  },
  'editorial-noir': {
    id: 'editorial-noir',
    name: 'Editorial Noir',
    description: 'Sade, keskin tipografi ve sıcak kemik tonları',
    bgBase: '#0c0c0c',
    meshColors: ['#e5e5e5', '#737373', '#262626'],
    accent: '#f5f5f4',
    accentText: '#0c0c0c',
    textPrimary: '#fafaf9',
    textMuted: '#a8a29e',
    cardBg: 'rgba(24, 24, 24, 0.78)',
    cardBorder: 'rgba(245, 245, 244, 0.18)',
    fontDisplay: 'font-serif tracking-tight font-bold',
    fontBody: 'font-sans',
    badgeStyle: 'bg-[#f5f5f4] text-[#0c0c0c]',
  },
  'vapor-sunset': {
    id: 'vapor-sunset',
    name: 'Vapor Sunset',
    description: 'Akışkan mercan, kehribar ve derin okyanus geçişleri',
    bgBase: '#120818',
    meshColors: ['#ff6b6b', '#f59e0b', '#7c3aed'],
    accent: '#ff8e53',
    accentText: '#120818',
    textPrimary: '#fff7ed',
    textMuted: '#fdba74',
    cardBg: 'rgba(28, 12, 36, 0.72)',
    cardBorder: 'rgba(255, 142, 83, 0.32)',
    fontDisplay: 'font-sans tracking-tight font-extrabold',
    fontBody: 'font-sans',
    badgeStyle: 'bg-[#ff8e53] text-[#120818]',
  },
  'cyber-brutalism': {
    id: 'cyber-brutalism',
    name: 'Cyber Brutalism',
    description: 'Ham ızgara estetiği, elektrik mavisi ve keskin hatlar',
    bgBase: '#050814',
    meshColors: ['#00f0ff', '#ff0055', '#1e293b'],
    accent: '#00f0ff',
    accentText: '#050814',
    textPrimary: '#f0f9ff',
    textMuted: '#7dd3fc',
    cardBg: 'rgba(8, 14, 32, 0.85)',
    cardBorder: 'rgba(0, 240, 255, 0.45)',
    fontDisplay: 'font-mono tracking-tighter font-black uppercase',
    fontBody: 'font-mono',
    badgeStyle: 'bg-[#00f0ff] text-[#050814]',
  },
  'swiss-crimson': {
    id: 'swiss-crimson',
    name: 'Swiss Crimson',
    description: 'Keskin İsviçre ızgarası, sıcak siyah ve parlak kırmızı',
    bgBase: '#110b0b',
    meshColors: ['#ff4d3d', '#991b1b', '#27272a'],
    accent: '#ff4d3d',
    accentText: '#110b0b',
    textPrimary: '#faf7f5',
    textMuted: '#a8a29e',
    cardBg: 'rgba(26, 16, 16, 0.8)',
    cardBorder: 'rgba(255, 77, 61, 0.3)',
    fontDisplay: 'font-sans tracking-tight font-black',
    fontBody: 'font-sans',
    badgeStyle: 'bg-[#ff4d3d] text-[#110b0b]',
  },
  'matcha-studio': {
    id: 'matcha-studio',
    name: 'Matcha Studio',
    description: 'Derin orman yeşili ve yumuşak matcha vurguları',
    bgBase: '#081410',
    meshColors: ['#a3e635', '#15803d', '#0f3d2e'],
    accent: '#a3e635',
    accentText: '#081410',
    textPrimary: '#f3f7f2',
    textMuted: '#86a895',
    cardBg: 'rgba(13, 28, 22, 0.8)',
    cardBorder: 'rgba(163, 230, 53, 0.28)',
    fontDisplay: 'font-sans tracking-tight font-extrabold',
    fontBody: 'font-sans',
    badgeStyle: 'bg-[#a3e635] text-[#081410]',
  },
  'terracotta-warm': {
    id: 'terracotta-warm',
    name: 'Terracotta Warm',
    description: 'Toprak tonları, sıcak kehribar ve editoryal serif',
    bgBase: '#170e0b',
    meshColors: ['#f97316', '#9a3412', '#451a03'],
    accent: '#fb923c',
    accentText: '#170e0b',
    textPrimary: '#fef3eb',
    textMuted: '#d6b29a',
    cardBg: 'rgba(32, 20, 15, 0.82)',
    cardBorder: 'rgba(251, 146, 60, 0.3)',
    fontDisplay: 'font-serif tracking-tight font-bold',
    fontBody: 'font-sans',
    badgeStyle: 'bg-[#fb923c] text-[#170e0b]',
  },
  'cobalt-gold': {
    id: 'cobalt-gold',
    name: 'Cobalt Gold',
    description: 'Gece kobalt mavisi ve altın varak kontrastı',
    bgBase: '#070d1f',
    meshColors: ['#fbbf24', '#1d4ed8', '#1e3a8a'],
    accent: '#fbbf24',
    accentText: '#070d1f',
    textPrimary: '#f8fafc',
    textMuted: '#94a3b8',
    cardBg: 'rgba(12, 20, 44, 0.82)',
    cardBorder: 'rgba(251, 191, 36, 0.32)',
    fontDisplay: 'font-serif tracking-tight font-bold',
    fontBody: 'font-sans',
    badgeStyle: 'bg-[#fbbf24] text-[#070d1f]',
  },
};

export const THEME_LIST = Object.values(THEMES);

export const BRAND_PALETTES: Array<{ id: string; name: string; customTheme: CustomTheme }> = [
  {
    id: 'obsidian-slate',
    name: 'Obsidian Slate',
    customTheme: { bgBase: '#0b0f19', accent: '#38bdf8', fontStyle: 'sans' },
  },
  {
    id: 'emerald-fintech',
    name: 'Emerald Fintech',
    customTheme: { bgBase: '#071510', accent: '#34d399', fontStyle: 'sans' },
  },
  {
    id: 'editorial-ivory',
    name: 'Editorial Ivory',
    customTheme: { bgBase: '#141210', accent: '#f59e0b', fontStyle: 'serif' },
  },
];

const FONT_PRESETS: Record<CustomTheme['fontStyle'], { display: string; body: string }> = {
  sans: { display: 'font-sans tracking-tight font-black', body: 'font-sans' },
  serif: { display: 'font-serif tracking-tight font-bold', body: 'font-sans' },
  mono: { display: 'font-mono tracking-tighter font-black uppercase', body: 'font-mono' },
};

function getContrastText(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#090910' : '#f8fafc';
}

export function resolveTheme(themeId: ThemeId, custom?: CustomTheme): ThemeConfig {
  const base = THEMES[themeId];
  if (!custom) return base;

  const fonts = FONT_PRESETS[custom.fontStyle];
  return {
    ...base,
    bgBase: custom.bgBase,
    accent: custom.accent,
    accentText: getContrastText(custom.accent),
    meshColors: [custom.accent, base.meshColors[1], base.meshColors[2]],
    cardBorder: `${custom.accent}4d`,
    fontDisplay: fonts.display,
    fontBody: fonts.body,
  };
}
