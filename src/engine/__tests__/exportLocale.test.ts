import { describe, expect, it } from 'vitest';
import { resolveTheme } from '../../schema/themes';
import { WrapProjectSchema } from '../../schema/wrap.schema';
import { extractHighlights } from '../exportOgCard';
import { renderProjectFrame, type Canvas2D } from '../slideCanvas';

const project = WrapProjectSchema.parse({
  id: 'locale-test',
  title: 'Locale test',
  themeId: 'spotify-2027-acid',
  slides: [
    { id: 's1', type: 'big-stat', durationMs: 5000, value: 1482, unit: 'commits', label: 'This year' },
  ],
});

function renderedTexts(locale?: 'tr' | 'en'): string[] {
  const texts: string[] = [];
  const gradient = { addColorStop: () => {} };
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (target, key: string) => {
      if (key in target) return target[key];
      if (key === 'fillText') return (text: string) => texts.push(text);
      if (key === 'measureText') return () => ({ width: 0 });
      return () => gradient;
    },
  }) as unknown as Canvas2D;

  const theme = resolveTheme(project.themeId, project.customTheme);
  renderProjectFrame(ctx, project, theme, 0, 1, locale);
  return texts;
}

describe('export number format', () => {
  it('formats big-stat values in the given locale on exported slides', () => {
    expect(renderedTexts('en')).toContain('1,482');
    expect(renderedTexts('tr')).toContain('1.482');
  });

  it('formats big-stat values in the given locale on the OG card', () => {
    expect(extractHighlights(project, 'en')).toEqual([{ label: 'commits', value: '1,482' }]);
    expect(extractHighlights(project, 'tr')).toEqual([{ label: 'commits', value: '1.482' }]);
  });

  it('falls back to Turkish formatting without a locale', () => {
    expect(renderedTexts()).toContain('1.482');
    expect(extractHighlights(project)[0].value).toBe('1.482');
  });
});
