import { describe, expect, it } from 'vitest';
import { WrapProjectSchema, type WrapProject } from '../../schema/wrap.schema';
import { buildAskAiWrappedPrompt, parseAiJsonResponse } from '../aiPromptTemplate';

const project: WrapProject = {
  id: 'ai-recap',
  title: 'Chat recap',
  themeId: 'matcha-studio',
  slides: [
    {
      id: 'hero',
      type: 'hero',
      durationMs: 5000,
      badge: 'AI chat',
      title: 'Chat recap',
      subtitle: 'A summary of activity',
    },
    {
      id: 'stat',
      type: 'big-stat',
      durationMs: 5500,
      value: 12,
      unit: 'prompts',
      label: 'Messages sent',
    },
    {
      id: 'comparison',
      type: 'comparison',
      durationMs: 6000,
      title: 'Activity',
      beforeLabel: 'Day',
      beforeValue: '60%',
      afterLabel: 'Night',
      afterValue: '40%',
      deltaLabel: 'Peak 10:00',
      beforePercent: 60,
      afterPercent: 40,
    },
    {
      id: 'topics',
      type: 'top-list',
      durationMs: 6500,
      title: 'Topics',
      items: [{ rank: 1, title: 'Python', metric: '3 mentions' }],
    },
    {
      id: 'persona',
      type: 'persona',
      durationMs: 6500,
      archetype: 'Curious builder',
      title: 'Curious builder',
      description: 'You explore ideas through conversation.',
      traits: ['Curious', 'Analytical'],
    },
    {
      id: 'summary',
      type: 'summary',
      durationMs: 7500,
      title: 'Summary',
      handle: 'AI chat',
      stats: [
        { label: 'Prompts', value: '12' },
        { label: 'Peak hour', value: '10:00' },
      ],
    },
  ],
};

describe('AI prompt and response helpers', () => {
  it('builds a localized prompt with schema, privacy, slide, theme, and payload rules', () => {
    const prompt = buildAskAiWrappedPrompt('tr', 'matcha-studio');
    expect(prompt).toContain('Türkçe');
    expect(prompt).toContain('Use themeId "matcha-studio" exactly');
    expect(prompt).toContain('1-20 slides');
    expect(prompt).toContain('hero');
    expect(prompt).toContain('big-stat');
    expect(prompt).toContain('comparison');
    expect(prompt).toContain('top-list');
    expect(prompt).toContain('persona');
    expect(prompt).toContain('summary');
    expect(prompt).toContain('Do not include message excerpts');
  });

  it('strips Markdown fences and surrounding prose before validating JSON', () => {
    const result = parseAiJsonResponse(
      `Here is the result:\n\`\`\`json\n${JSON.stringify(project)}\n\`\`\`\nHope this helps.`
    );
    expect(result.success).toBe(true);
    if (result.success) expect(WrapProjectSchema.safeParse(result.project).success).toBe(true);
  });

  it('returns an error for missing or invalid JSON', () => {
    expect(parseAiJsonResponse('No structured result here').success).toBe(false);
    expect(parseAiJsonResponse('{ invalid json }')).toMatchObject({
      success: false,
      error: 'The response contains invalid JSON.',
    });
  });

  it('formats readable field paths for schema failures', () => {
    const result = parseAiJsonResponse(JSON.stringify({
      ...project,
      slides: [{ id: 'stat', type: 'big-stat', value: Number.POSITIVE_INFINITY }],
    }));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain('slides.0');
      expect(result.error).toContain('unit');
    }
  });

  it('rejects pasted JSON that contains first-person or private chat text', () => {
    const result = parseAiJsonResponse(JSON.stringify({
      ...project,
      slides: project.slides.map((slide) =>
        slide.type === 'hero'
          ? { ...slide, subtitle: 'I need help with a private medical issue' }
          : slide
      ),
    }));
    expect(result).toMatchObject({
      success: false,
      error: 'Privacy check failed: remove personal details or chat excerpts from the JSON.',
    });
  });
});
