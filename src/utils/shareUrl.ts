import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { WrapProjectSchema, type WrapProject } from '../schema/wrap.schema';

const HASH_PREFIX = '#wrap=';
export const MAX_HASH_LENGTH = 32_768;
export const MAX_JSON_LENGTH = 131_072;
const SHORTLINK_THRESHOLD = 2_000;

export function encodeWrapToHash(project: WrapProject): string {
  const json = JSON.stringify(project);
  return `${HASH_PREFIX}${compressToEncodedURIComponent(json)}`;
}

export function decodeWrapFromHash(hash: string): WrapProject | null {
  if (!hash || !hash.startsWith(HASH_PREFIX)) return null;
  const encoded = hash.slice(HASH_PREFIX.length);
  if (!encoded || encoded.length > MAX_HASH_LENGTH) return null;

  try {
    const json = decompressFromEncodedURIComponent(encoded);
    if (!json || json.length > MAX_JSON_LENGTH) return null;
    const parsed = JSON.parse(json);
    const result = WrapProjectSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function isEmbedMode(search = typeof window !== 'undefined' ? window.location.search : ''): boolean {
  return new URLSearchParams(search).get('embed') === '1';
}

export function parseShortlinkEndpoint(
  raw = import.meta.env.VITE_SHORTLINK_API_URL?.trim()
): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.hostname === 'api.example.com') return null;
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export async function createShortShareUrl(
  project: WrapProject,
  endpoint = parseShortlinkEndpoint()
): Promise<string | null> {
  if (!endpoint || typeof fetch === 'undefined') return null;
  try {
    const res = await fetch(`${endpoint}/shorten`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { id?: unknown };
    if (typeof data.id !== 'string' || !data.id) return null;
    return `${window.location.origin}${window.location.pathname}?s=${encodeURIComponent(data.id)}`;
  } catch {
    return null;
  }
}

export async function fetchWrapFromShortId(
  search: string,
  endpoint = parseShortlinkEndpoint()
): Promise<WrapProject | null> {
  const id = new URLSearchParams(search).get('s');
  if (!id || !endpoint || typeof fetch === 'undefined') return null;
  try {
    const res = await fetch(`${endpoint}/${encodeURIComponent(id)}`, {
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return null;
    const raw = (await res.json()) as unknown;
    const parsed = WrapProjectSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function buildShareUrl(project: WrapProject): string {
  const hash = encodeWrapToHash(project);
  return `${window.location.origin}${window.location.pathname}${hash}`;
}

export function buildEmbedCode(project: WrapProject, customUrl?: string): string {
  const hash = encodeWrapToHash(project);
  const src =
    customUrl ??
    `${window.location.origin}${window.location.pathname}?embed=1${hash}`;
  const safeTitle = project.title.replace(/"/g, '&quot;');
  return `<iframe src="${src}" title="${safeTitle}" width="400" height="711" style="border:0;border-radius:20px;overflow:hidden;" loading="lazy" allow="autoplay"></iframe>`;
}

export async function copyShareUrl(project: WrapProject): Promise<boolean> {
  const hash = encodeWrapToHash(project);
  let url = `${window.location.origin}${window.location.pathname}${hash}`;
  if (hash.length > SHORTLINK_THRESHOLD) {
    const shortUrl = await createShortShareUrl(project);
    if (shortUrl) url = shortUrl;
  }
  window.history.replaceState(null, '', hash);
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}

export async function copyEmbedCode(project: WrapProject): Promise<boolean> {
  const code = buildEmbedCode(project);
  try {
    await navigator.clipboard.writeText(code);
    return true;
  } catch {
    return false;
  }
}
