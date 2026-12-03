import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOCALES } from '../../i18n/types';
import { WrapProjectSchema } from '../../schema/wrap.schema';
import { fetchNpmWrap } from '../npmWrap';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchNpmWrap', () => {
  it('builds a six-slide maintainer wrap and skips an individual package 404', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      expect(init?.signal).toBeDefined();
      if (url.includes('/-/v1/search?')) {
        return new Response(
          JSON.stringify({
            total: 2,
            objects: [
              {
                package: {
                  name: 'first-package',
                  version: '2.1.0',
                  keywords: ['cli'],
                  maintainers: [{ username: 'atacanymc' }],
                },
              },
              {
                package: {
                  name: 'missing-package',
                  version: '1.0.0',
                  maintainers: [{ username: 'atacanymc' }],
                },
              },
              {
                package: {
                  name: 'unrelated-package',
                  version: '4.0.0',
                  maintainers: [{ username: 'someone-else' }],
                },
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url.endsWith('/missing-package')) {
        return new Response('{}', { status: 404 });
      }
      return new Response(JSON.stringify({ downloads: 1200 }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const wrap = await fetchNpmWrap('~atacanymc', 'cyber-brutalism', 'en');

    expect(WrapProjectSchema.safeParse(wrap).success).toBe(true);
    expect(wrap.slides).toHaveLength(6);
    expect(wrap.slides[0]).toMatchObject({
      type: 'hero',
      title: '~atacanymc',
      subtitle: '2 published packages. Latest listed version: 2.1.0.',
    });
    expect(wrap.slides[1]).toMatchObject({ type: 'big-stat', value: 1200 });
    expect(wrap.slides[3]).toMatchObject({
      type: 'top-list',
      items: [{ title: 'first-package' }],
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('maintainer:atacanymc');
  });

  it('supports scoped package metadata and ranks last-month daily peaks', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('https://registry.npmjs.org/')) {
        return new Response(
          JSON.stringify({
            name: '@scope/pkg',
            version: '3.2.1',
            description: 'A package',
            keywords: ['sdk'],
            versions: { '3.2.0': {}, '3.2.1': {} },
          }),
          { status: 200 }
        );
      }
      if (url.includes('/point/last-year/')) {
        return new Response(JSON.stringify({ downloads: 12000 }), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          downloads: [
            { day: '2026-11-01', downloads: 120 },
            { day: '2026-11-02', downloads: 420 },
          ],
        }),
        { status: 200 }
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const wrap = await fetchNpmWrap('@scope/pkg', 'matcha-studio', 'en', 'package');

    expect(WrapProjectSchema.safeParse(wrap).success).toBe(true);
    expect(wrap.slides).toHaveLength(6);
    expect(wrap.slides[0]).toMatchObject({ title: '@scope/pkg', subtitle: 'Latest published version: 3.2.1.' });
    expect(wrap.slides[1]).toMatchObject({ value: 12000 });
    expect(wrap.slides[3]).toMatchObject({ type: 'top-list' });
    expect(wrap.slides[3]?.type === 'top-list' ? wrap.slides[3].items[0] : null).toMatchObject({
      metric: '420',
      subtext: 'downloads that day',
    });
    expect(wrap.slides[4]).toMatchObject({ archetype: 'SDK Architect' });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls.map(([url]) => String(url)).join(' ')).toContain('%40scope%2Fpkg');
  });

  it('validates generated projects for every supported locale', async () => {
    for (const { id } of LOCALES) {
      const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/-/v1/search?')) {
          return new Response(
            JSON.stringify({
              total: 1,
              objects: [
                { package: { name: 'locale-package', version: '1.0.0', maintainers: [{ username: 'maintainer' }] } },
              ],
            }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({ downloads: 15 }), { status: 200 });
      });
      vi.stubGlobal('fetch', fetchMock);
      const project = await fetchNpmWrap('maintainer', 'editorial-noir', id);
      expect(WrapProjectSchema.safeParse(project).success).toBe(true);
    }
  });

  it('returns localized errors for not found, rate limit, empty results and invalid handles', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.startsWith('https://registry.npmjs.org/')) {
          return new Response('{}', { status: 404 });
        }
        return new Response('{}', { status: 200 });
      })
    );
    await expect(fetchNpmWrap('@scope/missing', 'matcha-studio', 'en', 'package')).rejects.toThrow(
      'No matching npm user or package was found.'
    );

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 429 }))
    );
    await expect(fetchNpmWrap('package', 'matcha-studio', 'en', 'package')).rejects.toThrow(
      'npm download statistics are rate limited. Try again later.'
    );

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ total: 0, objects: [] }), { status: 200 }))
    );
    await expect(fetchNpmWrap('maintainer', 'matcha-studio', 'en')).rejects.toThrow(
      'No published packages or download data were found.'
    );

    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(fetchNpmWrap('bad/name', 'matcha-studio', 'en')).rejects.toThrow(
      'Enter a valid npm username or package name.'
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('localizes network timeouts', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new DOMException('Timed out', 'TimeoutError');
      })
    );

    await expect(fetchNpmWrap('maintainer', 'matcha-studio', 'en')).rejects.toThrow(
      'Could not reach the public npm APIs. Check your connection and try again.'
    );
  });
});
