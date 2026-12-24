import { afterEach, describe, expect, it, vi } from 'vitest';
import { WrapProjectSchema } from '../../schema/wrap.schema';
import { importFileToWrap } from '../importers';
import {
  buildDiscogsWrap,
  fetchDiscogsWrap,
  type DiscogsReleaseRecord,
} from '../discogsWrap';

const themeId = 'editorial-noir';

function release(
  overrides: Partial<DiscogsReleaseRecord> = {}
): DiscogsReleaseRecord {
  return {
    artist: 'Artist Name (2)',
    title: 'Record title',
    label: 'Example Label',
    format: 'LP, Album',
    releasedYear: 1978,
    dateAdded: new Date('2026-03-15T12:00:00Z'),
    rating: 5,
    folder: 'Collection',
    ...overrides,
  };
}

function apiRelease(index: number) {
  return {
    rating: 4,
    date_added: '2026-01-02T10:00:00-08:00',
    folder_name: 'Collection',
    basic_information: {
      title: `Release ${index}`,
      year: 1980,
      artists: [{ name: `Artist ${index} (2)` }],
      labels: [{ name: 'Example Label' }],
      formats: [{ name: 'Vinyl', descriptions: ['LP', 'Album'] }],
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Discogs Wrapped', () => {
  it('parses quoted CSV commas without shifting fields', async () => {
    const csv = [
      'Artist,Title,Label,Catalog#,Format,Released,Date Added,Collection Rating,Folder',
      '"Artist Name (2)","Record, Title","Label One, Label Two","SPV 08-1381, 08-1382","LP, Album, Reissue",1978,2026-03-15,5,Collection',
    ].join('\r\n');
    const file = new File([csv], 'discogs_collection.csv', { type: 'text/csv' });

    const project = await importFileToWrap(file, themeId, 'en');
    const list = project.slides.find((slide) => slide.type === 'top-list');
    const summary = project.slides.find((slide) => slide.type === 'summary');

    expect(WrapProjectSchema.safeParse(project).success).toBe(true);
    expect(project.id.startsWith('discogs-')).toBe(true);
    expect(list?.type === 'top-list' && list.items[0]?.title).toBe('Artist Name');
    expect(list?.type === 'top-list' && list.items[0]?.subtext).toBe('Label One');
    expect(summary?.type === 'summary' && summary.stats[2]?.value).toBe('Vinyl');
  });

  it('supports commas and line breaks inside RFC 4180 quoted fields', async () => {
    const csv = [
      'Artist,Title,Label,Catalog#,Format,Released,Date Added',
      '"Artist, One","Title with',
      'a line break","Label, One","CAT-1","12""",1999,2025-01-01',
    ].join('\r\n');

    const project = await importFileToWrap(
      new File([csv], 'collection.csv', { type: 'text/csv' }),
      themeId,
      'en'
    );
    const list = project.slides.find((slide) => slide.type === 'top-list');
    const summary = project.slides.find((slide) => slide.type === 'summary');
    expect(list?.type === 'top-list' && list.items[0]?.title).toBe('Artist');
    expect(summary?.type === 'summary' && summary.stats[2]?.value).toBe('Vinyl');
  });

  it('enforces the existing 20 MB file-import cap for collection CSVs', async () => {
    const file = new File(
      [new Uint8Array(20 * 1024 * 1024 + 1)],
      'discogs_collection.csv',
      { type: 'text/csv' }
    );
    await expect(importFileToWrap(file, themeId, 'en')).rejects.toThrow(
      '20 MB import limit'
    );
  });

  it('removes Discogs artist disambiguation suffixes in shared builder output', () => {
    const project = buildDiscogsWrap([release()], '@recordfan', themeId, 'en');
    const list = project.slides.find((slide) => slide.type === 'top-list');

    expect(WrapProjectSchema.safeParse(project).success).toBe(true);
    expect(list?.type === 'top-list' && list.items[0]?.title).toBe('Artist Name');
  });

  it('caps public collection pagination at three requests', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({
      pagination: { pages: 8 },
      releases: Array.from({ length: 100 }, (_, index) => apiRelease(index)),
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const project = await fetchDiscogsWrap('recordfan', themeId, 'en');

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://api.discogs.com/users/recordfan/collection/folders/0/releases?per_page=100&page=1',
      'https://api.discogs.com/users/recordfan/collection/folders/0/releases?per_page=100&page=2',
      'https://api.discogs.com/users/recordfan/collection/folders/0/releases?per_page=100&page=3',
    ]);
    const requestOptions = fetchMock.mock.calls[0]?.[1];
    expect(requestOptions?.headers).toBeUndefined();
    expect(requestOptions?.signal).toBeDefined();
    expect(WrapProjectSchema.safeParse(project).success).toBe(true);
  });

  it.each([
    [403, 'private'],
    [401, 'private'],
    [404, 'not found'],
    [429, 'limiting requests'],
  ])('shows a useful hint for API status %s', async (status, errorMessage) => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status })));
    await expect(fetchDiscogsWrap('recordfan', themeId, 'en')).rejects.toThrow(errorMessage);
  });

  it('rejects invalid usernames before making a request', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchDiscogsWrap('bad/name', themeId, 'en')).rejects.toThrow(
      'Enter a valid Discogs username'
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects collections with no releases', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      pagination: { pages: 1 },
      releases: [],
    }), { status: 200 })));

    await expect(fetchDiscogsWrap('recordfan', themeId, 'en')).rejects.toThrow(
      'No releases were found'
    );
  });

  it('localizes Discogs CSV wraps into tr, en, and de without falling back to Turkish', async () => {
    const csv = [
      'Catalog#,Artist,Title,Label,Format,Rating,Released,release_id,CollectionFolder,Date Added',
      'LP-1,Teoman,Teoman,Avrupa Müzik,"LP, Album",5,2010,7025106,Uncategorized,2024-05-01 12:00:00',
    ].join('\n');

    const trWrap = await importFileToWrap(
      new File([csv], 'AtaCanYmc-collection-20261204-1608.csv', { type: 'text/csv' }),
      themeId,
      'tr'
    );
    const enWrap = await importFileToWrap(
      new File([csv], 'AtaCanYmc-collection-20261204-1608.csv', { type: 'text/csv' }),
      themeId,
      'en'
    );
    const deWrap = await importFileToWrap(
      new File([csv], 'collection.csv', { type: 'text/csv' }),
      themeId,
      'de'
    );

    expect(trWrap.slides[0].kicker).toBe('PLAK KOLEKSİYONUNUZ');
    expect(enWrap.slides[0].kicker).toBe('YOUR RECORD COLLECTION');
    expect(deWrap.slides[0].kicker).toBe('DEINE PLATTENSAMMLUNG');
    expect(enWrap.slides[0].type === 'hero' && enWrap.slides[0].title).toBe('@AtaCanYmc');
    expect(deWrap.slides[0].type === 'hero' && deWrap.slides[0].title).toBe('Discogs Wrapped');
    expect(enWrap.title).toBe('@AtaCanYmc Discogs Wrapped');
    expect(deWrap.title).toBe('Discogs Wrapped');
    expect(JSON.stringify(enWrap.slides)).not.toContain('{count}');
    expect(JSON.stringify(deWrap.slides)).not.toContain('{count}');
  });
});
