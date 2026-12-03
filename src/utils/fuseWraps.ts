import { WrapProjectSchema, type Slide, type SummarySlide, type WrapProject } from '../schema/wrap.schema';
import { FUSION_COPY } from '../i18n/fusion';
import type { Locale } from '../i18n/types';
import { encodeWrapToHash, MAX_HASH_LENGTH } from './shareUrl';

export type FusionMode = 'replace' | 'append' | 'smart-merge';

export interface FuseWrapsOptions {
  baseProject: WrapProject;
  incomingProject: WrapProject;
  sourceLabel: string;
  mode: FusionMode;
  locale: Locale;
}

export interface FuseWrapsResult {
  project: WrapProject;
  droppedCount: number;
  estimatedHashLength: number;
  exceedsHashCap: boolean;
}

const MAX_SLIDES = 20;
const HASH_WARNING_THRESHOLD = Math.floor(MAX_HASH_LENGTH * 0.9);

function sourceSlug(sourceLabel: string): string {
  return sourceLabel
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 12) || 'source';
}

function uniqueSlides(
  slides: Slide[],
  prefixIncoming = false,
  sourceLabel = '',
  existingIds: Set<string> = new Set()
): Slide[] {
  const ids = new Set(existingIds);

  return slides.map((slide) => {
    const root = prefixIncoming
      ? `in-${sourceSlug(sourceLabel)}-${slide.id}`
      : slide.id;
    let id = root.slice(0, 64) || 'slide';
    let suffix = 1;
    while (ids.has(id)) {
      const ending = `-${suffix++}`;
      id = `${root.slice(0, 64 - ending.length)}${ending}`;
    }
    ids.add(id);
    return id === slide.id ? slide : { ...slide, id };
  });
}

function inferProjectSources(project: WrapProject): string[] {
  const searchable = `${project.title} ${project.slides.find((slide) => slide.type === 'hero')?.badge ?? ''}`.toLowerCase();
  const knownSources = ['GitHub', 'Spotify', 'Strava', 'WhatsApp', 'CSV / JSON'];
  return knownSources.filter((source) => searchable.includes(source.toLowerCase()));
}

function sourceNames(baseProject: WrapProject, sourceLabel: string): string[] {
  const names = [...inferProjectSources(baseProject), ...sourceLabel.split(/\s*\+\s*/)];
  return [...new Set(names.map((name) => name.trim()).filter(Boolean))];
}

function summarizedStats(project: WrapProject): Array<{ label: string; value: string }> {
  const summary = project.slides.find((slide): slide is SummarySlide => slide.type === 'summary');
  if (summary) return summary.stats;

  return project.slides
    .filter((slide) => slide.type === 'big-stat')
    .map((slide) => ({
      label: slide.label.slice(0, 40),
      value: `${slide.value} ${slide.unit}`.trim().slice(0, 40),
    }));
}

function createSummary(
  baseProject: WrapProject,
  incomingProject: WrapProject,
  sourceLabel: string,
  locale: Locale
): SummarySlide {
  const fusionCopy = FUSION_COPY[locale];
  const sources = sourceNames(baseProject, sourceLabel);
  const baseStats = summarizedStats(baseProject);
  const incomingStats = summarizedStats(incomingProject);
  const combinedStats = Array.from(
    { length: Math.max(baseStats.length, incomingStats.length) },
    (_, index) => [baseStats[index], incomingStats[index]]
  )
    .flat()
    .filter((stat): stat is { label: string; value: string } => stat !== undefined);
  const stats = combinedStats
    .filter((stat, index, all) =>
      all.findIndex((candidate) => candidate.label === stat.label && candidate.value === stat.value) === index
    )
    .slice(0, 6);

  if (stats.length < 2) {
    stats.push(
      { label: fusionCopy.summarySources, value: String(Math.max(sources.length, 2)) },
      {
        label: fusionCopy.summarySlides,
        value: String(baseProject.slides.length + incomingProject.slides.length),
      }
    );
  }

  const sourceHandle = sources.join(' + ').slice(0, 80) || sourceLabel.slice(0, 80);
  const previousSummary = baseProject.slides.find(
    (slide): slide is SummarySlide => slide.type === 'summary'
  );
  const incomingSummary = incomingProject.slides.find(
    (slide): slide is SummarySlide => slide.type === 'summary'
  );
  const template = previousSummary ?? incomingSummary;

  return {
    id: 'fusion-summary',
    type: 'summary',
    durationMs: template?.durationMs ?? 7500,
    kicker: fusionCopy.summaryKicker,
    title: fusionCopy.summaryTitle,
    handle: template?.handle ?? sourceHandle,
    stats: stats.slice(0, 6),
    footerNote: sources.join(' + ').slice(0, 120) || template?.footerNote,
  };
}

function validateResult(
  project: WrapProject,
  droppedCount: number
): FuseWrapsResult {
  const parsed = WrapProjectSchema.parse(project);
  const encoded = encodeWrapToHash(parsed);
  const estimatedHashLength = encoded.length;
  const payloadLength = Math.max(0, estimatedHashLength - '#wrap='.length);

  return {
    project: parsed,
    droppedCount,
    estimatedHashLength,
    exceedsHashCap: payloadLength >= HASH_WARNING_THRESHOLD,
  };
}

export function fuseWraps({
  baseProject,
  incomingProject,
  sourceLabel,
  mode,
  locale,
}: FuseWrapsOptions): FuseWrapsResult {
  if (mode === 'replace') {
    return validateResult(
      {
        ...incomingProject,
        slides: uniqueSlides(incomingProject.slides),
      },
      0
    );
  }

  if (mode === 'append') {
    const baseSlides = uniqueSlides(baseProject.slides);
    const incomingSlides = uniqueSlides(
      incomingProject.slides,
      true,
      sourceLabel,
      new Set(baseSlides.map((slide) => slide.id))
    );
    const availableSlots = Math.max(0, MAX_SLIDES - baseSlides.length);
    return validateResult(
      {
        ...baseProject,
        brandKit: baseProject.brandKit ?? incomingProject.brandKit,
        slides: [...baseSlides, ...incomingSlides.slice(0, availableSlots)],
      },
      Math.max(0, incomingSlides.length - availableSlots)
    );
  }

  const copy = FUSION_COPY[locale];
  const sources = sourceNames(baseProject, sourceLabel);
  const sourceText = sources.join(' + ').slice(0, 80);
  const sourceHero = baseProject.slides.find((slide) => slide.type === 'hero')
    ?? incomingProject.slides.find((slide) => slide.type === 'hero');
  const hero: Slide = sourceHero
    ? {
        ...sourceHero,
        id: 'fusion-hero',
        badge: sourceText || sourceHero.badge,
        subtitle: copy.heroSubtitle.replace('{sources}', sourceText).slice(0, 400),
      }
    : {
        id: 'fusion-hero',
        type: 'hero',
        durationMs: 5000,
        kicker: copy.heroKicker,
        badge: sourceText || 'OneWrap',
        title: baseProject.title.slice(0, 120),
        subtitle: copy.heroSubtitle.replace('{sources}', sourceText).slice(0, 400),
      };

  const baseContent = baseProject.slides.filter(
    (slide) => slide !== sourceHero && slide.type !== 'summary' && slide.type !== 'hero'
  );
  const incomingContent = incomingProject.slides.filter(
    (slide) => slide.type !== 'summary' && slide.type !== 'hero'
  );
  const summary = createSummary(baseProject, incomingProject, sourceLabel, locale);
  const candidates = uniqueSlides(
    [hero, ...baseContent, ...incomingContent, summary],
    false,
    sourceLabel
  );

  const nonSummary = candidates.slice(0, -1);
  const opening = nonSummary[0];
  const content = nonSummary.slice(1);
  const selected = new Set<Slide>();
  const selectedTypes = new Set<Slide['type']>();
  if (opening) selectedTypes.add(opening.type);
  const availableSlots = MAX_SLIDES - 2;

  for (const slide of content) {
    if (selected.size >= availableSlots) break;
    if (!selectedTypes.has(slide.type)) {
      selected.add(slide);
      selectedTypes.add(slide.type);
    }
  }
  for (const slide of content) {
    if (selected.size >= availableSlots) break;
    selected.add(slide);
  }

  const slides: Slide[] = [
    ...(opening ? [opening] : []),
    ...content.filter((slide) => selected.has(slide)),
    summary,
  ];
  const droppedCount = Math.max(
    0,
    baseProject.slides.length +
      incomingProject.slides.length -
      selected.size -
      (sourceHero ? 1 : 0)
  );
  const project: WrapProject = {
    ...baseProject,
    brandKit: baseProject.brandKit ?? incomingProject.brandKit,
    slides,
  };
  return validateResult(project, droppedCount);
}

export function inferFusionSources(project: WrapProject): string[] {
  return inferProjectSources(project);
}
