import { z } from 'zod';

export const ThemeIdSchema = z.enum([
  'spotify-2027-acid',
  'editorial-noir',
  'vapor-sunset',
  'cyber-brutalism',
  'swiss-crimson',
  'matcha-studio',
  'terracotta-warm',
  'cobalt-gold',
]);

export type ThemeId = z.infer<typeof ThemeIdSchema>;
export const SoundPresetSchema = z.enum([
  'auto',
  'off',
  'acid-pulse',
  'noir-lofi',
  'vapor-synth',
  'cyber-arp',
  'matcha-ambient',
  'golden-bossa',
  'midnight-techno',
  'chiptune-arcade',
  'cinematic-swell',
]);
export type SoundPreset = z.infer<typeof SoundPresetSchema>;

const HexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const CustomThemeSchema = z.object({
  bgBase: HexColorSchema,
  accent: HexColorSchema,
  fontStyle: z.enum(['sans', 'serif', 'mono']),
});

export type CustomTheme = z.infer<typeof CustomThemeSchema>;

export const BrandKitSchema = z.object({
  name: z.string().min(1).max(60),
  logoUrl: z
    .string()
    .max(12_000)
    .refine(
      (val) =>
        val === '' ||
        /^https:\/\//i.test(val) ||
        /^data:image\/(png|jpeg|webp|svg\+xml);base64,/i.test(val),
      'Logo must be an https:// URL or base64 image'
    )
    .optional(),
});

export type BrandKit = z.infer<typeof BrandKitSchema>;

const BaseSlideSchema = z.object({
  id: z.string().min(1).max(64),
  durationMs: z.number().int().min(1500).max(30000).default(5500),
  kicker: z.string().max(80).optional(),
});

export const HeroSlideSchema = BaseSlideSchema.extend({
  type: z.literal('hero'),
  badge: z.string().min(1).max(80),
  title: z.string().min(1).max(160),
  subtitle: z.string().min(1).max(400),
});

export const BigStatSlideSchema = BaseSlideSchema.extend({
  type: z.literal('big-stat'),
  value: z.number().finite(),
  unit: z.string().min(1).max(40),
  label: z.string().min(1).max(160),
  comparison: z.string().max(400).optional(),
});

export const TopListItemSchema = z.object({
  rank: z.number().int().min(1),
  title: z.string().min(1).max(80),
  metric: z.string().min(1).max(40),
  subtext: z.string().max(120).optional(),
});

export const TopListSlideSchema = BaseSlideSchema.extend({
  type: z.literal('top-list'),
  title: z.string().min(1).max(160),
  items: z.array(TopListItemSchema).min(1).max(5),
});

export const PersonaTraitScoreSchema = z.object({
  label: z.string().min(1).max(32),
  score: z.number().finite().min(0).max(100),
});

export const PersonaSlideSchema = BaseSlideSchema.extend({
  type: z.literal('persona'),
  archetype: z.string().min(1).max(80),
  code: z.string().regex(/^[A-Z0-9]{2,6}$/).optional(),
  title: z.string().min(1).max(160),
  description: z.string().min(1).max(400),
  traits: z.array(z.string().min(1).max(40)).min(1).max(6),
  traitScores: z.array(PersonaTraitScoreSchema).min(1).max(4).optional(),
});

export const SummaryStatSchema = z.object({
  label: z.string().min(1).max(40),
  value: z.string().min(1).max(40),
});

export const SummarySlideSchema = BaseSlideSchema.extend({
  type: z.literal('summary'),
  title: z.string().min(1).max(160),
  handle: z.string().min(1).max(80),
  stats: z.array(SummaryStatSchema).min(2).max(6),
  footerNote: z.string().max(120).optional(),
});

export const ComparisonSlideSchema = BaseSlideSchema.extend({
  type: z.literal('comparison'),
  title: z.string().min(1).max(160),
  beforeLabel: z.string().min(1).max(60),
  beforeValue: z.string().min(1).max(40),
  afterLabel: z.string().min(1).max(60),
  afterValue: z.string().min(1).max(40),
  deltaLabel: z.string().min(1).max(40),
  beforePercent: z.number().finite().min(0).max(100),
  afterPercent: z.number().finite().min(0).max(100),
  footnote: z.string().max(240).optional(),
});

export const HeatmapSlideSchema = BaseSlideSchema.extend({
  type: z.literal('heatmap'),
  title: z.string().min(1).max(120),
  subtitle: z.string().max(180).optional(),
  variant: z.enum(['calendar', 'weekly-hours', 'monthly']).default('calendar'),
  columns: z.number().int().min(4).max(53),
  rows: z.number().int().min(1).max(31),
  levels: z.array(z.number().int().min(0).max(4)).min(4).max(371),
  peakCell: z
    .object({
      index: z.number().int().min(0).max(370),
      label: z.string().min(1).max(80),
    })
    .optional(),
  legendLow: z.string().max(24).default('Az'),
  legendHigh: z.string().max(24).default('Çok'),
  footnote: z.string().max(140).optional(),
});

export const SparklineSlideSchema = BaseSlideSchema.extend({
  type: z.literal('sparkline'),
  title: z.string().min(1).max(120),
  headlineValue: z.string().min(1).max(32),
  unit: z.string().max(24).optional(),
  points: z.array(z.number().finite()).min(3).max(90),
  startLabel: z.string().max(24),
  endLabel: z.string().max(24),
  peakLabel: z.string().max(64).optional(),
  deltaBadge: z.string().max(24).optional(),
  fillArea: z.boolean().default(true),
  smooth: z.boolean().default(true),
});

export const QuizSlideSchema = BaseSlideSchema.extend({
  type: z.literal('quiz'),
  question: z.string().min(1).max(160),
  options: z.array(z.string().min(1).max(60)).min(2).max(4),
  correctIndex: z.number().int().min(0).max(3),
  revealValue: z.string().min(1).max(60),
  revealNote: z.string().max(200).optional(),
});

export const SlideSchema = z.discriminatedUnion('type', [
  HeroSlideSchema,
  BigStatSlideSchema,
  TopListSlideSchema,
  PersonaSlideSchema,
  SummarySlideSchema,
  ComparisonSlideSchema,
  HeatmapSlideSchema,
  SparklineSlideSchema,
  QuizSlideSchema,
]);

export const WrapProjectSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(120),
  themeId: ThemeIdSchema,
  customTheme: CustomThemeSchema.optional(),
  brandKit: BrandKitSchema.optional(),
  soundPreset: SoundPresetSchema.optional(),
  slides: z.array(SlideSchema).min(1).max(20),
});

export const TemplatePackSchema = z.object({
  format: z.literal('onewrap-pack'),
  version: z.literal(1),
  name: z.string().min(1).max(80),
  themeId: ThemeIdSchema,
  customTheme: CustomThemeSchema.optional(),
  brandKit: BrandKitSchema.optional(),
  soundPreset: SoundPresetSchema.optional(),
  slides: z.array(SlideSchema).min(1).max(20),
});

export type HeroSlide = z.infer<typeof HeroSlideSchema>;
export type BigStatSlide = z.infer<typeof BigStatSlideSchema>;
export type TopListSlide = z.infer<typeof TopListSlideSchema>;
export type PersonaSlide = z.infer<typeof PersonaSlideSchema>;
export type SummarySlide = z.infer<typeof SummarySlideSchema>;
export type ComparisonSlide = z.infer<typeof ComparisonSlideSchema>;
export type HeatmapSlide = z.infer<typeof HeatmapSlideSchema>;
export type SparklineSlide = z.infer<typeof SparklineSlideSchema>;
export type QuizSlide = z.infer<typeof QuizSlideSchema>;
export type Slide = z.infer<typeof SlideSchema>;
export type WrapProject = z.infer<typeof WrapProjectSchema>;
export type TemplatePack = z.infer<typeof TemplatePackSchema>;
