import { describe, expect, it } from 'vitest';
import { WrapProjectSchema } from './wrap.schema';

const VALID_PROJECT = {
  id: 'test-wrap-2026',
  title: 'Test Wrap 2026',
  themeId: 'spotify-2027-acid',
  slides: [
    {
      id: 's1',
      type: 'hero',
      durationMs: 5000,
      badge: '2026',
      title: 'Hello World',
      subtitle: 'Sub',
    },
    {
      id: 's2',
      type: 'big-stat',
      durationMs: 5500,
      value: 1482,
      unit: 'commits',
      label: 'Total commits',
    },
    {
      id: 's3',
      type: 'comparison',
      durationMs: 6000,
      title: 'YoY',
      beforeLabel: '2025',
      beforeValue: '100',
      afterLabel: '2026',
      afterValue: '200',
      deltaLabel: '+100%',
      beforePercent: 50,
      afterPercent: 100,
    },
    {
      id: 's4',
      type: 'top-list',
      durationMs: 6500,
      title: 'Top',
      items: [{ rank: 1, title: 'TypeScript', metric: '90%' }],
    },
    {
      id: 's5',
      type: 'persona',
      durationMs: 6000,
      archetype: 'Builder',
      title: 'Night Owl',
      description: 'Ships late',
      traits: ['Fast', 'Clean'],
    },
    {
      id: 's6',
      type: 'summary',
      durationMs: 8000,
      title: '2026 Summary',
      handle: '@dev',
      stats: [
        { label: 'Commits', value: '1,482' },
        { label: 'PRs', value: '48' },
      ],
    },
  ],
};

describe('WrapProjectSchema', () => {
  it('accepts a valid project with all 6 slide types', () => {
    const res = WrapProjectSchema.safeParse(VALID_PROJECT);
    expect(res.success).toBe(true);
  });

  it('rejects NaN or Infinity in big-stat value', () => {
    const bad = structuredClone(VALID_PROJECT);
    (bad.slides[1] as { value: number }).value = Number.POSITIVE_INFINITY;
    expect(WrapProjectSchema.safeParse(bad).success).toBe(false);
  });

  it('rejects non-positive durationMs', () => {
    const bad = structuredClone(VALID_PROJECT);
    bad.slides[0].durationMs = 0;
    expect(WrapProjectSchema.safeParse(bad).success).toBe(false);
    bad.slides[0].durationMs = -1000;
    expect(WrapProjectSchema.safeParse(bad).success).toBe(false);
  });

  it('rejects invalid hex colors in customTheme', () => {
    const bad = {
      ...VALID_PROJECT,
      customTheme: { bgBase: 'red', accent: '#c8ff00', fontStyle: 'sans' },
    };
    expect(WrapProjectSchema.safeParse(bad).success).toBe(false);
  });

  it('rejects unsafe javascript: URI in brandKit.logoUrl', () => {
    const bad = {
      ...VALID_PROJECT,
      brandKit: { name: 'Acme', logoUrl: 'javascript:alert(1)' },
    };
    expect(WrapProjectSchema.safeParse(bad).success).toBe(false);
  });
});
