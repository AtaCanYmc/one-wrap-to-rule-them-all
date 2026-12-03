import { describe, expect, it } from 'vitest';
import {
  WrapProjectSchema,
  type Slide,
  type WrapProject,
} from '../../schema/wrap.schema';
import { fuseWraps } from '../fuseWraps';

function hero(id: string, source: string): Slide {
  return {
    id,
    type: 'hero',
    durationMs: 5000,
    kicker: `${source} wrap`,
    badge: source,
    title: `${source} year`,
    subtitle: `Highlights from ${source}`,
  };
}

function stat(id: string, source: string, value: number): Slide {
  return {
    id,
    type: 'big-stat',
    durationMs: 5500,
    kicker: source,
    value,
    unit: 'items',
    label: `${source} highlights`,
  };
}

function summary(id: string, source: string, value: number): Slide {
  return {
    id,
    type: 'summary',
    durationMs: 7500,
    title: `${source} summary`,
    handle: source,
    stats: [
      { label: `${source} total`, value: String(value) },
      { label: `${source} streak`, value: '12' },
    ],
  };
}

function project(source: string, slides?: Slide[]): WrapProject {
  return {
    id: `${source.toLowerCase()}-wrap`,
    title: `${source} Wrapped`,
    themeId: 'spotify-2027-acid',
    slides: slides ?? [
      hero(`${source}-hero`, source),
      stat(`${source}-stat`, source, 42),
      summary(`${source}-summary`, source, 42),
    ],
  };
}

function noisyText(length: number, seed: number): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let state = seed;
  return Array.from({ length }, () => {
    state = (state * 48271) % 2_147_483_647;
    return alphabet[state % alphabet.length];
  }).join('');
}

describe('fuseWraps', () => {
  it('keeps one hero and summary while merging two and three sources', () => {
    const github = project('GitHub');
    const spotify = project('Spotify');
    const first = fuseWraps({
      baseProject: github,
      incomingProject: spotify,
      sourceLabel: 'Spotify',
      mode: 'smart-merge',
      locale: 'en',
    });
    const whatsapp = project('WhatsApp');
    const second = fuseWraps({
      baseProject: first.project,
      incomingProject: whatsapp,
      sourceLabel: 'WhatsApp',
      mode: 'smart-merge',
      locale: 'en',
    });

    for (const result of [first, second]) {
      expect(result.project.slides.filter((slide) => slide.type === 'hero')).toHaveLength(1);
      expect(result.project.slides.filter((slide) => slide.type === 'summary')).toHaveLength(1);
      expect(WrapProjectSchema.safeParse(result.project).success).toBe(true);
    }

    expect(second.project.slides[0]?.type).toBe('hero');
    if (second.project.slides[0]?.type === 'hero') {
      expect(second.project.slides[0].badge).toContain('GitHub');
      expect(second.project.slides[0].badge).toContain('Spotify');
      expect(second.project.slides[0].badge).toContain('WhatsApp');
    }

    const closing = second.project.slides.at(-1);
    expect(closing?.type).toBe('summary');
    if (closing?.type === 'summary') {
      expect(closing.stats.length).toBeGreaterThanOrEqual(2);
      expect(closing.stats.length).toBeLessThanOrEqual(6);
      expect(closing.stats.some((item) => item.label.includes('Spotify'))).toBe(true);
      expect(closing.stats.some((item) => item.label.includes('WhatsApp'))).toBe(true);
    }
  });

  it('keeps slide IDs unique and within 64 characters, and caps append at 20 slides', () => {
    const baseSlides = [
      hero('in-csv-json-item-0', 'CSV / JSON'),
      stat('same-id', 'Base', 1),
    ];
    const incomingSlides = Array.from({ length: 20 }, (_, index) =>
      stat(index === 0 ? 'item-0' : `item-${index}`, 'Incoming', index)
    );
    incomingSlides[1] = { ...incomingSlides[1]!, id: 'same-id' };
    incomingSlides[2] = { ...incomingSlides[2]!, id: 'same-id' };

    const result = fuseWraps({
      baseProject: project('Base', baseSlides),
      incomingProject: project('Incoming', incomingSlides),
      sourceLabel: 'CSV / JSON',
      mode: 'append',
      locale: 'en',
    });
    const ids = result.project.slides.map((slide) => slide.id);

    expect(result.project.slides).toHaveLength(20);
    expect(result.droppedCount).toBe(2);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => id.length <= 64)).toBe(true);
    expect(WrapProjectSchema.safeParse(result.project).success).toBe(true);
  });

  it('preserves the base theme and adopts an incoming brand kit when the base has none', () => {
    const base = project('GitHub');
    const incoming = {
      ...project('Spotify'),
      themeId: 'editorial-noir' as const,
      brandKit: { name: 'Spotify', logoUrl: 'https://example.com/logo.png' },
    };

    const result = fuseWraps({
      baseProject: base,
      incomingProject: incoming,
      sourceLabel: 'Spotify',
      mode: 'smart-merge',
      locale: 'en',
    });

    expect(result.project.themeId).toBe(base.themeId);
    expect(result.project.brandKit).toEqual(incoming.brandKit);
    expect(WrapProjectSchema.safeParse(result.project).success).toBe(true);
  });

  it('warns when the estimated compressed hash approaches its size cap', () => {
    const noisyItems = Array.from({ length: 5 }, (_, index) => ({
      rank: index + 1,
      title: noisyText(80, index + 1),
      metric: noisyText(40, index + 20),
      subtext: noisyText(120, index + 40),
    }));
    const incomingSlides: Slide[] = Array.from({ length: 20 }, (_, index) => ({
      id: `list-${index}`,
      type: 'top-list',
      durationMs: 5500,
      title: noisyText(120, index + 100),
      items: noisyItems.map((item, itemIndex) => ({
        ...item,
        rank: itemIndex + 1,
        title: noisyText(80, index * 10 + itemIndex + 1),
        metric: noisyText(40, index * 10 + itemIndex + 20),
        subtext: noisyText(120, index * 10 + itemIndex + 40),
      })),
    }));
    const incoming = {
      ...project('Large', incomingSlides),
      brandKit: {
        name: 'Large source',
        logoUrl: `data:image/png;base64,${noisyText(11_950, 987654)}`,
      },
    };
    const result = fuseWraps({
      baseProject: project('Base', [hero('base-hero', 'Base')]),
      incomingProject: incoming,
      sourceLabel: 'Large source',
      mode: 'append',
      locale: 'en',
    });

    expect(result.estimatedHashLength).toBeGreaterThan(0);
    expect(result.exceedsHashCap).toBe(true);
    expect(WrapProjectSchema.safeParse(result.project).success).toBe(true);
  });
});
