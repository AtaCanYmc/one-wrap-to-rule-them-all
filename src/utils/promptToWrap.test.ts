import { afterEach, describe, expect, it, vi } from 'vitest';
import { WrapProjectSchema } from '../schema/wrap.schema';
import { generateWrapFromPrompt } from './promptToWrap';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('promptToWrap', () => {
  it('rejects empty prompts', async () => {
    await expect(generateWrapFromPrompt('   ', 'editorial-noir')).rejects.toThrow();
  });

  it('generates a valid local WrapProject without API key', async () => {
    const res = await generateWrapFromPrompt(
      '2026 yılında 1200 km koştum, 24 kitap okudum ve 3 maraton bitirdim.',
      'matcha-studio'
    );
    expect(res.source).toBe('local');
    expect(WrapProjectSchema.safeParse(res.project).success).toBe(true);
  });

  it('uses remote BYOK endpoint when apiKey is provided', async () => {
    const validRemote = {
      id: 'remote-wrap',
      title: 'Remote Wrap',
      themeId: 'editorial-noir',
      slides: [
        {
          id: 'h1',
          type: 'hero',
          durationMs: 5000,
          badge: '2026',
          title: 'Remote Title',
          subtitle: 'Sub',
        },
      ],
    };

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            choices: [{ message: { content: JSON.stringify(validRemote) } }],
          }),
          { status: 200 }
        )
      )
    );

    const res = await generateWrapFromPrompt('2026 özetim', 'editorial-noir', {
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o-mini',
      apiKey: 'sk-test-123',
    });
    expect(res.source).toBe('remote');
    expect(res.project.id).toBe('remote-wrap');
  });
});
