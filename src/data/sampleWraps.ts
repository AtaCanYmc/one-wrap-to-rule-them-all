import type { ThemeId, WrapProject } from '../schema/wrap.schema';
import type { Locale } from '../i18n/types';
import type { GenericSamplePack, SampleLocalePack } from './sampleTypes';
import tr from '../i18n/samples/tr';

const SAMPLE_LOADERS: Record<Locale, () => Promise<{ default: SampleLocalePack }>> = {
  tr: async () => ({ default: tr }),
  en: () => import('../i18n/samples/en'),
  de: () => import('../i18n/samples/de'),
  fr: () => import('../i18n/samples/fr'),
  es: () => import('../i18n/samples/es'),
  it: () => import('../i18n/samples/it'),
  ru: () => import('../i18n/samples/ru'),
  zh: () => import('../i18n/samples/zh'),
  ja: () => import('../i18n/samples/ja'),
};

const loadedPacks: Partial<Record<Locale, SampleLocalePack>> = { tr };

export async function loadSamplePack(locale: Locale): Promise<SampleLocalePack> {
  const cached = loadedPacks[locale];
  if (cached) return cached;
  const loader = SAMPLE_LOADERS[locale] ?? SAMPLE_LOADERS.tr;
  const mod = await loader();
  loadedPacks[locale] = mod.default;
  return mod.default;
}

export const SAMPLE_IDS = new Set([
  'dev-life-2026',
  'friendship-2026',
  'finance-2026',
  'fitness-2026',
  'reading-2026',
  'travel-2026',
  'gaming-2026',
  'creator-2026',
]);

function buildStandardWrap(
  id: string,
  themeId: ThemeId,
  statValue: number,
  copy: GenericSamplePack,
  footerNote: string
): WrapProject {
  return {
    id,
    title: copy.title,
    themeId,
    slides: [
      {
        id: `${id}-hero`,
        type: 'hero',
        durationMs: 5000,
        kicker: copy.heroKicker,
        badge: copy.heroBadge,
        title: copy.heroTitle,
        subtitle: copy.heroSubtitle,
      },
      {
        id: `${id}-stat`,
        type: 'big-stat',
        durationMs: 5500,
        kicker: copy.statKicker,
        value: statValue,
        unit: copy.statUnit,
        label: copy.statLabel,
        comparison: copy.statComparison,
      },
      {
        id: `${id}-list`,
        type: 'top-list',
        durationMs: 6500,
        kicker: copy.listKicker,
        title: copy.listTitle,
        items: copy.listItems.map((item, idx) => ({ rank: idx + 1, ...item })),
      },
      {
        id: `${id}-persona`,
        type: 'persona',
        durationMs: 6000,
        kicker: copy.personaKicker,
        archetype: copy.personaArchetype,
        title: copy.personaTitle,
        description: copy.personaDescription,
        traits: copy.personaTraits,
      },
      {
        id: `${id}-summary`,
        type: 'summary',
        durationMs: 8000,
        kicker: copy.summaryKicker,
        title: copy.summaryTitle,
        handle: '@onewrap',
        stats: copy.summaryStats,
        footerNote,
      },
    ],
  };
}

export function getSampleWraps(locale: Locale): WrapProject[] {
  const pack = loadedPacks[locale] ?? tr;

  return [
    {
      id: 'dev-life-2026',
      title: pack.dev.title,
      themeId: 'spotify-2027-acid',
      slides: [
        {
          id: 'hero-1',
          type: 'hero',
          durationMs: 5000,
          kicker: pack.dev.heroKicker,
          badge: pack.dev.heroBadge,
          title: pack.dev.heroTitle,
          subtitle: pack.dev.heroSubtitle,
        },
        {
          id: 'stat-1',
          type: 'big-stat',
          durationMs: 5500,
          kicker: pack.dev.statKicker,
          value: 1482,
          unit: pack.dev.statUnit,
          label: pack.dev.statLabel,
          comparison: pack.dev.statComparison,
        },
        {
          id: 'comp-1',
          type: 'comparison',
          durationMs: 6000,
          kicker: pack.dev.compKicker,
          title: pack.dev.compTitle,
          beforeLabel: pack.dev.compBeforeLabel,
          beforeValue: pack.dev.compBeforeValue,
          afterLabel: pack.dev.compAfterLabel,
          afterValue: pack.dev.compAfterValue,
          deltaLabel: '+128%',
          beforePercent: 44,
          afterPercent: 100,
          footnote: pack.dev.compFootnote,
        },
        {
          id: 'list-1',
          type: 'top-list',
          durationMs: 6500,
          kicker: pack.dev.listKicker,
          title: pack.dev.listTitle,
          items: pack.dev.listItems.map((item, idx) => ({ rank: idx + 1, ...item })),
        },
        {
          id: 'persona-1',
          type: 'persona',
          durationMs: 6000,
          kicker: pack.dev.personaKicker,
          archetype: pack.dev.personaArchetype,
          title: pack.dev.personaTitle,
          description: pack.dev.personaDescription,
          traits: pack.dev.personaTraits,
        },
        {
          id: 'summary-1',
          type: 'summary',
          durationMs: 8000,
          kicker: pack.dev.summaryKicker,
          title: pack.dev.summaryTitle,
          handle: '@atacan.dev',
          stats: pack.dev.summaryStats,
          footerNote: pack.footerNote,
        },
      ],
    },
    {
      id: 'friendship-2026',
      title: pack.friendship.title,
      themeId: 'vapor-sunset',
      slides: [
        {
          id: 'hero-2',
          type: 'hero',
          durationMs: 5000,
          kicker: pack.friendship.heroKicker,
          badge: pack.friendship.heroBadge,
          title: pack.friendship.heroTitle,
          subtitle: pack.friendship.heroSubtitle,
        },
        {
          id: 'stat-2',
          type: 'big-stat',
          durationMs: 5500,
          kicker: pack.friendship.statKicker,
          value: 18420,
          unit: pack.friendship.statUnit,
          label: pack.friendship.statLabel,
          comparison: pack.friendship.statComparison,
        },
        {
          id: 'list-2',
          type: 'top-list',
          durationMs: 6500,
          kicker: pack.friendship.listKicker,
          title: pack.friendship.listTitle,
          items: pack.friendship.listItems.map((item, idx) => ({ rank: idx + 1, ...item })),
        },
        {
          id: 'persona-2',
          type: 'persona',
          durationMs: 6000,
          kicker: pack.friendship.personaKicker,
          archetype: pack.friendship.personaArchetype,
          title: pack.friendship.personaTitle,
          description: pack.friendship.personaDescription,
          traits: pack.friendship.personaTraits,
        },
        {
          id: 'summary-2',
          type: 'summary',
          durationMs: 8000,
          kicker: pack.friendship.summaryKicker,
          title: pack.friendship.summaryTitle,
          handle: 'Deniz & Ece',
          stats: pack.friendship.summaryStats,
          footerNote: pack.footerNote,
        },
      ],
    },
    {
      id: 'finance-2026',
      title: pack.finance.title,
      themeId: 'editorial-noir',
      slides: [
        {
          id: 'hero-3',
          type: 'hero',
          durationMs: 5000,
          kicker: pack.finance.heroKicker,
          badge: pack.finance.heroBadge,
          title: pack.finance.heroTitle,
          subtitle: pack.finance.heroSubtitle,
        },
        {
          id: 'stat-3',
          type: 'big-stat',
          durationMs: 5500,
          kicker: pack.finance.statKicker,
          value: 28,
          unit: '%',
          label: pack.finance.statLabel,
          comparison: pack.finance.statComparison,
        },
        {
          id: 'list-3',
          type: 'top-list',
          durationMs: 6500,
          kicker: pack.finance.listKicker,
          title: pack.finance.listTitle,
          items: pack.finance.listItems.map((item, idx) => ({ rank: idx + 1, ...item })),
        },
        {
          id: 'persona-3',
          type: 'persona',
          durationMs: 6000,
          kicker: pack.finance.personaKicker,
          archetype: pack.finance.personaArchetype,
          title: pack.finance.personaTitle,
          description: pack.finance.personaDescription,
          traits: pack.finance.personaTraits,
        },
        {
          id: 'summary-3',
          type: 'summary',
          durationMs: 8000,
          kicker: pack.finance.summaryKicker,
          title: pack.finance.summaryTitle,
          handle: pack.finance.summaryHandle,
          stats: pack.finance.summaryStats,
          footerNote: pack.footerNote,
        },
      ],
    },
    buildStandardWrap('fitness-2026', 'matcha-studio', 1240, pack.fitness, pack.footerNote),
    buildStandardWrap('reading-2026', 'terracotta-warm', 38, pack.reading, pack.footerNote),
    buildStandardWrap('travel-2026', 'cobalt-gold', 14, pack.travel, pack.footerNote),
    buildStandardWrap('gaming-2026', 'cyber-brutalism', 642, pack.gaming, pack.footerNote),
    buildStandardWrap('creator-2026', 'swiss-crimson', 52, pack.creator, pack.footerNote),
  ];
}

export const SAMPLE_WRAPS = getSampleWraps('tr');
