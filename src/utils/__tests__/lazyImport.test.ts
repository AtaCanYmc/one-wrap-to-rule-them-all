import { describe, it, expect, vi } from 'vitest';
import { isChunkLoadError, reloadOnceOnChunkError } from '../lazyImport';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key: string) => map.get(key) ?? null,
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    removeItem: (key: string) => {
      map.delete(key);
    },
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

describe('lazyImport', () => {
  it('detects dynamic import and chunk load errors across browsers', () => {
    expect(
      isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://example.com/assets/exportMp4.js')),
    ).toBe(true);
    expect(isChunkLoadError(new Error('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new Error('error loading dynamically imported module'))).toBe(true);
    expect(isChunkLoadError(new Error('Loading chunk 42 failed.'))).toBe(true);
    expect(isChunkLoadError(new Error('Network timeout'))).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
  });

  it('reloads once and enforces the 15s cooldown window', () => {
    const storage = createMemoryStorage();
    const reload = vi.fn();

    expect(reloadOnceOnChunkError(storage, reload, 10_000)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);

    // Within 15s cooldown -> suppressed
    expect(reloadOnceOnChunkError(storage, reload, 20_000)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);

    // After 15s cooldown -> allowed again
    expect(reloadOnceOnChunkError(storage, reload, 26_000)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });
});
