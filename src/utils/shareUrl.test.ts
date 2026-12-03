import { describe, expect, it } from 'vitest';
import { decodeWrapFromHash, encodeWrapToHash } from './shareUrl';
import type { WrapProject } from '../schema/wrap.schema';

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
});
