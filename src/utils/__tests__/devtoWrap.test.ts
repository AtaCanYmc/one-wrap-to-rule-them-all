import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchDevtoWrap } from '../devtoWrap';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('fetchDevtoWrap', () => {
  it('builds a valid WrapProject from Dev.to articles API', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          {
            id: 1,
            title: 'Building Zero-Backend Apps',
            published_at: '2026-03-01T10:00:00Z',
            positive_reactions_count: 120,
            comments_count: 14,
            reading_time_minutes: 6,
            tag_list: ['typescript', 'webdev'],
            user: { name: 'Ada', username: 'ada' },
          },
          {
            id: 2,
            title: 'WebCodecs in Practice',
            published_at: '2026-05-12T10:00:00Z',
            positive_reactions_count: 85,
            comments_count: 9,
            reading_time_minutes: 8,
            tag_list: ['typescript'],
            user: { name: 'Ada', username: 'ada' },
          },
        ]),
        { status: 200 }
      )
    );

    const wrap = await fetchDevtoWrap('@ada', 'editorial-noir', 'en');
    expect(wrap.id).toBe('devto-ada');
    expect(wrap.slides).toHaveLength(5);
    expect(wrap.slides[1]).toMatchObject({ type: 'big-stat', value: 205 });
  });

  it('rejects invalid usernames', async () => {
    await expect(fetchDevtoWrap('bad user!', 'editorial-noir', 'en')).rejects.toThrow();
  });
});
