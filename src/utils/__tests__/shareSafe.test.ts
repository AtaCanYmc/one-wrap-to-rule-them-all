import { describe, expect, it } from 'vitest';
import { WrapProjectSchema, type WrapProject } from '../../schema/wrap.schema';
import { sanitizeProjectForShare, sanitizeTextForShare } from '../shareSafe';

describe('shareSafe', () => {
  it('masks emails, URLs, currency amounts, phones, and long quoted snippets', () => {
    const raw =
      'Contact alice@example.com or https://secret.internal/doc for $12,500 or 45.000 TL (+90 555 123 45 67) "this is a very long private prompt snippet"';
    const masked = sanitizeTextForShare(raw);
    expect(masked).not.toContain('alice@example.com');
    expect(masked).not.toContain('https://secret.internal/doc');
    expect(masked).not.toContain('$12,500');
    expect(masked).not.toContain('45.000 TL');
    expect(masked).not.toContain('555 123');
    expect(masked).not.toContain('very long private prompt snippet');
  });

  it('redacts summary handle and strips brandKit while keeping WrapProject valid', () => {
    const project: WrapProject = {
      id: 'test-safe',
      title: 'Team Recap for alice@example.com',
      themeId: 'editorial-noir',
      brandKit: { name: 'Secret Corp' },
      slides: [
        {
          id: 'h1',
          type: 'hero',
          durationMs: 5000,
          badge: '2026',
          title: 'Budget $50,000',
          subtitle: 'Visit https://internal.corp',
        },
        {
          id: 's1',
          type: 'summary',
          durationMs: 7500,
          title: 'Summary',
          handle: '@alice_private',
          stats: [
            { label: 'Spend', value: '$50,000' },
            { label: 'Items', value: '42' },
          ],
        },
      ],
    };

    const sanitized = sanitizeProjectForShare(project, 'en');
    expect(WrapProjectSchema.safeParse(sanitized).success).toBe(true);
    expect(sanitized.brandKit).toBeUndefined();
    const summary = sanitized.slides.find((s) => s.type === 'summary');
    expect(summary?.type === 'summary' ? summary.handle : '').toBe('Private Recap');
    expect(JSON.stringify(sanitized)).not.toContain('$50,000');
    expect(JSON.stringify(sanitized)).not.toContain('alice@example.com');
  });
});
