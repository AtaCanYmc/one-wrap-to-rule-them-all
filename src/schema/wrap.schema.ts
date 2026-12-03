import { z } from 'zod';

export const ThemeIdSchema = z.enum([
  'spotify-2027-acid',
  'editorial-noir',
  'vapor-sunset',
  'cyber-brutalism',
]);

export type ThemeId = z.infer<typeof ThemeIdSchema>;

const BaseSlideSchema = z.object({
  id: z.string().min(1),
  durationMs: z.number().int().min(1500).max(30000).default(5500),
  kicker: z.string().optional(),
});

export const HeroSlideSchema = BaseSlideSchema.extend({
  type: z.literal('hero'),
  badge: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
});

export const BigStatSlideSchema = BaseSlideSchema.extend({
  type: z.literal('big-stat'),
  value: z.number(),
  unit: z.string().min(1),
  label: z.string().min(1),
  comparison: z.string().optional(),
});

export const TopListItemSchema = z.object({
  rank: z.number().int().min(1),
  title: z.string().min(1),
  metric: z.string().min(1),
  subtext: z.string().optional(),
});

export const TopListSlideSchema = BaseSlideSchema.extend({
  type: z.literal('top-list'),
  title: z.string().min(1),
  items: z.array(TopListItemSchema).min(1).max(5),
});

export const PersonaSlideSchema = BaseSlideSchema.extend({
  type: z.literal('persona'),
  archetype: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  traits: z.array(z.string().min(1)).min(1).max(6),
});

export const SummaryStatSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
});

export const SummarySlideSchema = BaseSlideSchema.extend({
  type: z.literal('summary'),
  title: z.string().min(1),
  handle: z.string().min(1),
  stats: z.array(SummaryStatSchema).min(2).max(6),
  footerNote: z.string().optional(),
});

export const SlideSchema = z.discriminatedUnion('type', [
  HeroSlideSchema,
  BigStatSlideSchema,
  TopListSlideSchema,
  PersonaSlideSchema,
  SummarySlideSchema,
]);

export const WrapProjectSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  themeId: ThemeIdSchema,
  slides: z.array(SlideSchema).min(1),
});

export type HeroSlide = z.infer<typeof HeroSlideSchema>;
export type BigStatSlide = z.infer<typeof BigStatSlideSchema>;
export type TopListSlide = z.infer<typeof TopListSlideSchema>;
export type PersonaSlide = z.infer<typeof PersonaSlideSchema>;
export type SummarySlide = z.infer<typeof SummarySlideSchema>;
export type Slide = z.infer<typeof SlideSchema>;
export type WrapProject = z.infer<typeof WrapProjectSchema>;
