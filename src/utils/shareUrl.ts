import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { WrapProjectSchema, type WrapProject } from '../schema/wrap.schema';

const HASH_PREFIX = '#wrap=';

export function encodeWrapToHash(project: WrapProject): string {
  const json = JSON.stringify(project);
  return `${HASH_PREFIX}${compressToEncodedURIComponent(json)}`;
}

export function decodeWrapFromHash(hash: string): WrapProject | null {
  if (!hash || !hash.startsWith(HASH_PREFIX)) return null;
  const encoded = hash.slice(HASH_PREFIX.length);
  if (!encoded) return null;

  try {
    const json = decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    const parsed = JSON.parse(json);
    const result = WrapProjectSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function buildShareUrl(project: WrapProject): string {
  const hash = encodeWrapToHash(project);
  return `${window.location.origin}${window.location.pathname}${hash}`;
}

export async function copyShareUrl(project: WrapProject): Promise<boolean> {
  const url = buildShareUrl(project);
  window.history.replaceState(null, '', encodeWrapToHash(project));
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}
