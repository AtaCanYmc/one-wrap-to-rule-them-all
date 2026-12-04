import { afterEach, describe, expect, it, vi } from 'vitest';
import { WrapProjectSchema } from '../../schema/wrap.schema';
import { fetchPyPIWrap } from '../pypiWrap';

afterEach(() => {
  vi.unstubAllGlobals();
});

function packageJson(name: string, version = '2.1.0') {
  const year = new Date().getFullYear();
  return {
    info: {
      name,
      version,
      author: 'Package Author',
      license: 'MIT',
      requires_python: '>=3.9',
      classifiers: [
        'Programming Language :: Python :: 3',
        'Programming Language :: Python :: 3.11',
        'Programming Language :: Python :: 3.12',
        'Topic :: Software Development :: Libraries',
      ],
      keywords: 'async sdk',
    },
    releases: {
      '1.0.0': [
        {
          upload_time_iso_8601: `${year - 1}-03-01T10:00:00Z`,
          packagetype: 'sdist',
        },
      ],
      [version]: [
        {
          upload_time_iso_8601: `${year}-05-02T10:00:00Z`,
          packagetype: 'bdist_wheel',
          filename: `${name}-${version}-py3-none-any.whl`,
        },
        {
          upload_time_iso_8601: `${year}-05-02T10:00:00Z`,
          packagetype: 'sdist',
        },
      ],
    },
  };
}

describe('fetchPyPIWrap', () => {
  it('creates a six-slide single-package wrap with stats and normalized package URLs', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      expect(init?.signal).toBeDefined();
      if (url === 'https://pypi.org/pypi/my-package/json') {
        return new Response(JSON.stringify(packageJson('my-package')), { status: 200 });
      }
      if (url === 'https://pypistats.org/api/packages/my-package/recent') {
        return new Response(
          JSON.stringify({ data: { last_day: 12, last_week: 230, last_month: 910 } }),
          { status: 200 }
        );
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    const wrap = await fetchPyPIWrap('My_Package', 'editorial-noir', 'en');

    expect(WrapProjectSchema.safeParse(wrap).success).toBe(true);
    expect(wrap.slides).toHaveLength(6);
    expect(wrap.slides[0]).toMatchObject({
      type: 'hero',
      title: 'my-package',
      badge: `PyPI ${new Date().getFullYear()}`,
    });
    expect(wrap.slides[1]).toMatchObject({
      type: 'big-stat',
      value: 910,
      label: 'Monthly PyPI downloads',
    });
    expect(wrap.slides[4]).toMatchObject({ type: 'persona', archetype: 'Async SDK Crafter' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('deduplicates PEP 503 names and tolerates a metadata 404 in a portfolio', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/pypi/missing/json')) return new Response('{}', { status: 404 });
      if (url.includes('pypi.org/pypi/')) {
        const name = url.split('/pypi/')[1]?.split('/json')[0] ?? 'unknown';
        return new Response(JSON.stringify(packageJson(name)), { status: 200 });
      }
      if (url.endsWith('/my-package/recent')) {
        return new Response(JSON.stringify({ data: { last_week: 100, last_month: 500 } }), {
          status: 200,
        });
      }
      return new Response('{}', { status: 429 });
    });
    vi.stubGlobal('fetch', fetchMock);

    const wrap = await fetchPyPIWrap(
      'My_Package, MY.PACKAGE\nsecond_pkg, missing',
      'matcha-studio',
      'en'
    );

    expect(WrapProjectSchema.safeParse(wrap).success).toBe(true);
    expect(wrap.slides).toHaveLength(6);
    expect(wrap.slides[0]).toMatchObject({
      type: 'hero',
      title: 'PyPI Portfolio',
      subtitle: '2 packages. Latest listed version: 2.1.0.',
    });
    expect(wrap.slides[1]).toMatchObject({
      type: 'big-stat',
      value: 4,
      label: 'Published PyPI releases',
    });
    expect(wrap.slides[3]).toMatchObject({
      type: 'top-list',
      title: 'PyPI packages by release count',
    });
    const serialized = JSON.stringify(wrap);
    expect(serialized).not.toContain('-1');
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });

  it('falls back to release metrics when pypistats is unavailable and never displays -1', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('pypi.org/pypi/')) {
        return new Response(JSON.stringify(packageJson('fallback-package')), { status: 200 });
      }
      throw new TypeError('CORS request failed');
    });
    vi.stubGlobal('fetch', fetchMock);

    const wrap = await fetchPyPIWrap('fallback-package', 'cyber-brutalism', 'en');

    expect(WrapProjectSchema.safeParse(wrap).success).toBe(true);
    expect(wrap.slides[1]).toMatchObject({
      type: 'big-stat',
      value: 2,
      unit: 'Releases',
    });
    expect(wrap.slides[5]).toMatchObject({
      type: 'summary',
      footerNote: 'Download statistics unavailable. Release and package metadata from PyPI.',
    });
    expect(JSON.stringify(wrap)).not.toContain('-1');
  });

  it('reports invalid, excessive, missing and unreachable package requests', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(fetchPyPIWrap('not a package', 'matcha-studio', 'en')).rejects.toThrow(
      'Enter one or more valid PyPI package names.'
    );
    await expect(
      fetchPyPIWrap(Array.from({ length: 21 }, (_, index) => `package-${index}`).join(','), 'matcha-studio', 'en')
    ).rejects.toThrow('Use up to 20 package names at a time.');
    expect(fetchMock).not.toHaveBeenCalled();

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{}', { status: 404 }))
    );
    await expect(fetchPyPIWrap('missing-package', 'matcha-studio', 'en')).rejects.toThrow(
      'No matching PyPI packages were found.'
    );

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new DOMException('Timed out', 'TimeoutError');
      })
    );
    await expect(fetchPyPIWrap('offline-package', 'matcha-studio', 'en')).rejects.toThrow(
      'Could not load PyPI package metadata. Check your connection and try again.'
    );
  });
});
