const CHUNK_RELOAD_KEY = 'onewrap:chunk-reload';
const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

const CHUNK_ERROR_PATTERNS = [
  'Failed to fetch dynamically imported module',
  'Importing a module script failed',
  'error loading dynamically imported module',
  'Loading chunk',
];

export function isChunkLoadError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  return CHUNK_ERROR_PATTERNS.some((pattern) => message.includes(pattern));
}

export function reloadOnceOnChunkError(
  storage: Storage | undefined = typeof window !== 'undefined' ? window.sessionStorage : undefined,
  reload: () => void = () => window.location.reload(),
  now: number = Date.now(),
): boolean {
  try {
    const lastReload = Number(storage?.getItem(CHUNK_RELOAD_KEY) ?? '0');
    if (lastReload > 0 && now - lastReload < CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }
    storage?.setItem(CHUNK_RELOAD_KEY, String(now));
  } catch {
    // Ignore storage access errors (e.g. private mode)
  }
  reload();
  return true;
}

export async function importWithRetry<T>(loader: () => Promise<T>): Promise<T> {
  try {
    return await loader();
  } catch (err) {
    if (isChunkLoadError(err) && reloadOnceOnChunkError()) {
      return new Promise<T>(() => {});
    }
    throw err;
  }
}
