import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildEmbedCode,
  createShortShareUrl,
  decodeWrapFromHash,
  encodeWrapToHash,
  fetchWrapFromShortId,
  isEmbedMode,
} from './shareUrl';
import type { WrapProject } from '../schema/wrap.schema';

afterEach(() => {
  vi.unstubAllGlobals();
});

const SAMPLE: WrapProject = {
  id: 'share-test',
  title: 'Share Test',
  themeId: 'editorial-noir',
  slides: [
    {
      id: 'hero-1',
      type: 'hero',
      durationMs: 5000,
      badge: '2026',
      title: 'Title',
      subtitle: 'Subtitle',
    },
  ],
};

describe('shareUrl', () => {
  it('round-trips a valid WrapProject through URL hash', () => {
    const hash = encodeWrapToHash(SAMPLE);
    expect(hash.startsWith('#wrap=')).toBe(true);
    const decoded = decodeWrapFromHash(hash);
    expect(decoded).toEqual(SAMPLE);
  });

  it('returns null for empty, wrong-prefix, or corrupted hashes', () => {
    expect(decodeWrapFromHash('')).toBeNull();
    expect(decodeWrapFromHash('#other=123')).toBeNull();
    expect(decodeWrapFromHash('#wrap=!!!not-valid-lz!!!')).toBeNull();
  });

  it('rejects oversized hashes exceeding 32768 chars', () => {
    const huge = '#wrap=' + 'A'.repeat(32_800);
    expect(decodeWrapFromHash(huge)).toBeNull();
  });

  it('detects embed mode and builds iframe code', () => {
    expect(isEmbedMode('?embed=1')).toBe(true);
    expect(isEmbedMode('?embed=0')).toBe(false);
    const iframe = buildEmbedCode(SAMPLE, 'https://onewrap.dev/?embed=1#wrap=abc');
    expect(iframe).toContain('<iframe src="https://onewrap.dev/?embed=1#wrap=abc"');
  });

  it('creates and fetches short-link wraps when endpoint is configured', async () => {
    vi.stubGlobal('window', { location: { origin: 'https://onewrap.dev', pathname: '/' } });
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/shorten')) {
          return new Response(JSON.stringify({ id: 'abc123' }), { status: 201 });
        }
        return new Response(JSON.stringify(SAMPLE), { status: 200 });
      })
    );

    const shortUrl = await createShortShareUrl(SAMPLE, 'https://short.example.workers.dev');
    expect(shortUrl).toBe('https://onewrap.dev/?s=abc123');

    const fetched = await fetchWrapFromShortId('?s=abc123', 'https://short.example.workers.dev');
    expect(fetched).toEqual(SAMPLE);
  });
});
