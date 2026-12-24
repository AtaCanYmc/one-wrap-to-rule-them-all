import { WrapProjectSchema, type Slide, type ThemeId, type WrapProject } from '../schema/wrap.schema';
import { loadLocaleMessages, TRANSLATIONS } from '../i18n/translations';
import type { DiscogsMessages, Locale } from '../i18n/types';

export interface DiscogsReleaseRecord {
  artist: string;
  title: string;
  label: string;
  format: string;
  releasedYear: number | null;
  dateAdded: Date | null;
  rating: number | null;
  folder: string | null;
}

export interface DiscogsCsvRow {
  Artist: string;
  Title: string;
  Label: string;
  Format: string;
  Released: string;
  'Date Added': string;
  'Collection Rating': string;
  Rating: string;
  Folder: string;
  CollectionFolder: string;
}

interface DiscogsApiArtist {
  name?: string;
}

interface DiscogsApiLabel {
  name?: string;
}

interface DiscogsApiFormat {
  name?: string;
  descriptions?: string[];
}

interface DiscogsApiRelease {
  rating?: number;
  date_added?: string;
  folder_name?: string;
  basic_information?: {
    title?: string;
    year?: number;
    artists?: DiscogsApiArtist[];
    labels?: DiscogsApiLabel[];
    formats?: DiscogsApiFormat[];
  };
}

interface DiscogsCollectionPage {
  pagination?: {
    pages?: number;
  };
  releases: DiscogsApiRelease[];
}

interface DiscogsAggregate {
  total: number;
  addedThisYear: number;
  vinyl: number;
  otherFormats: number;
  oldestYear: number | null;
  topDecade: string | null;
  topFormat: 'vinyl' | 'cd' | 'cassette' | 'other';
  formatCounts: Record<'vinyl' | 'cd' | 'cassette' | 'other', number>;
  topArtists: Array<{ name: string; count: number; topLabel: string }>;
  topLabels: Array<{ name: string; count: number }>;
}

const USERNAME_RE = /^[a-zA-Z0-9._-]{1,50}$/;
const MAX_API_PAGES = 3;
const PAGE_SIZE = 100;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function numberValue(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return value;
}

function dateValue(value: string): Date | null {
  const parsed = new Date(value);
  return value.trim() && Number.isFinite(parsed.getTime()) ? parsed : null;
}

function cleanArtistName(name: string): string {
  return name.replace(/\s+\(\d+\)$/, '').trim();
}

function splitNames(value: string): string[] {
  return value
    .split(/\s*,\s*/)
    .map(cleanArtistName)
    .filter(Boolean);
}

function isVinyl(format: string): boolean {
  return /\bvinyl\b|\blp\b|(?:^|[^a-z0-9])(?:12|10|7)\s*"(?:$|[^a-z0-9])/i.test(format);
}

function classifyFormat(format: string): 'vinyl' | 'cd' | 'cassette' | 'other' {
  if (isVinyl(format)) return 'vinyl';
  if (/\bcd\b/i.test(format)) return 'cd';
  if (/\bcassette\b|\bcass\b/i.test(format)) return 'cassette';
  return 'other';
}

function countTopValues(records: DiscogsReleaseRecord[], select: (record: DiscogsReleaseRecord) => string) {
  const counts = new Map<string, number>();
  for (const record of records) {
    for (const value of splitNames(select(record))) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function aggregateRecords(records: DiscogsReleaseRecord[], year: number): DiscogsAggregate {
  const formatCounts: DiscogsAggregate['formatCounts'] = {
    vinyl: 0,
    cd: 0,
    cassette: 0,
    other: 0,
  };
  const decades = new Map<number, number>();
  let addedThisYear = 0;
  let oldestYear: number | null = null;

  for (const record of records) {
    const format = record.format.trim() || 'Other';
    formatCounts[classifyFormat(format)]++;
    if (record.dateAdded?.getFullYear() === year) addedThisYear++;
    if (record.releasedYear !== null && record.releasedYear > 1900) {
      oldestYear = oldestYear === null ? record.releasedYear : Math.min(oldestYear, record.releasedYear);
      const decade = Math.floor(record.releasedYear / 10) * 10;
      decades.set(decade, (decades.get(decade) ?? 0) + 1);
    }
  }

  const topArtists = countTopValues(records, (record) => record.artist)
    .slice(0, 5)
    .map(([name, count]) => {
      const labels = new Map<string, number>();
      for (const record of records) {
        if (splitNames(record.artist).includes(name)) {
          for (const label of splitNames(record.label)) {
            labels.set(label, (labels.get(label) ?? 0) + 1);
          }
        }
      }
      const topLabel = [...labels.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
      return { name, count, topLabel: topLabel ?? '' };
    });

  const topLabels = countTopValues(records, (record) => record.label)
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));
  const formatCategories: Array<keyof typeof formatCounts> = ['vinyl', 'cd', 'cassette', 'other'];
  const topFormat = formatCategories.sort(
    (a, b) => formatCounts[b] - formatCounts[a] || a.localeCompare(b)
  )[0] ?? 'other';
  const topDecades = [...decades.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]);

  return {
    total: records.length,
    addedThisYear,
    vinyl: formatCounts.vinyl,
    otherFormats: records.length - formatCounts.vinyl,
    oldestYear,
    topDecade: topDecades[0] ? `${topDecades[0][0]}s` : null,
    topFormat,
    formatCounts,
    topArtists,
    topLabels,
  };
}

function interpolate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => String(values[key] ?? ''));
}

export function buildDiscogsWrap(
  records: DiscogsReleaseRecord[],
  handle: string,
  themeId: ThemeId,
  locale: Locale = 'tr',
  copyOverride?: DiscogsMessages
): WrapProject {
  const copy = copyOverride ?? TRANSLATIONS[locale].discogs;
  if (records.length === 0) throw new Error(copy.emptyCollection);

  const year = new Date().getFullYear();
  const number = (value: number) => value.toLocaleString(locale);
  const stats = aggregateRecords(records, year);
  const ownerHandle = handle.trim().slice(0, 80);
  const displayHandle = ownerHandle || copy.title;
  const oldest = stats.oldestYear === null ? copy.noYear : String(stats.oldestYear);
  const decade = stats.topDecade ?? copy.noYear;
  const vinylPercent = Math.round((stats.vinyl / stats.total) * 100);
  const otherPercent = 100 - vinylPercent;
  const addedPercent = Math.round((stats.addedThisYear / stats.total) * 100);
  const earlierPercent = 100 - addedPercent;
  const useYearComparison = stats.addedThisYear > 0;
  const archetype =
    stats.topLabels[0] && stats.total >= 5 &&
    stats.topLabels[0].count >= Math.ceil(stats.total * 0.3)
      ? copy.labelCompletionist
      : vinylPercent >= 75
        ? copy.analogPurist
        : stats.topDecade
          ? copy.crateDigger
          : copy.collector;
  const now = Date.now();
  const slides: Slide[] = [
    {
      id: `dg-hero-${now}`,
      type: 'hero',
      durationMs: 5000,
      kicker: copy.heroKicker,
      badge: `Discogs ${year}`,
      title: displayHandle,
      subtitle: interpolate(copy.heroSubtitle, {
        count: number(stats.total),
        oldest,
      }),
    },
    {
      id: `dg-stat-${now + 1}`,
      type: 'big-stat',
      durationMs: 5500,
      kicker: stats.addedThisYear > 0 ? copy.addedThisYearLabel : copy.totalKicker,
      value: stats.addedThisYear > 0 ? stats.addedThisYear : stats.total,
      unit: copy.totalUnit,
      label:
        stats.addedThisYear > 0
          ? copy.thisYearLabel
          : interpolate(copy.totalLabel, { count: number(stats.total) }),
      comparison: interpolate(copy.totalLabel, { count: number(stats.total) }),
    },
    {
      id: `dg-comp-${now + 2}`,
      type: 'comparison',
      durationMs: 6000,
      kicker: copy.comparisonKicker,
      title: useYearComparison ? copy.addedThisYearLabel : copy.formatSplitTitle,
      beforeLabel: useYearComparison ? copy.thisYearLabel : copy.vinyl,
      beforeValue: useYearComparison ? number(stats.addedThisYear) : `${vinylPercent}%`,
      afterLabel: useYearComparison ? copy.earlierLabel : copy.otherFormats,
      afterValue: useYearComparison ? number(stats.total - stats.addedThisYear) : `${otherPercent}%`,
      deltaLabel: useYearComparison ? `${addedPercent}%` : `${vinylPercent}% ${copy.vinyl}`,
      beforePercent: useYearComparison ? addedPercent : vinylPercent,
      afterPercent: useYearComparison ? earlierPercent : otherPercent,
    },
    {
      id: `dg-list-${now + 3}`,
      type: 'top-list',
      durationMs: 6500,
      kicker: copy.artistsKicker,
      title: copy.artistsTitle,
      items: stats.topArtists.length > 0
        ? stats.topArtists.map((artist, index) => ({
            rank: index + 1,
            title: artist.name.slice(0, 75),
            metric: `${number(artist.count)} ${copy.releaseMetric}`,
            subtext: (artist.topLabel || copy.unknownLabel).slice(0, 120),
          }))
        : [{
            rank: 1,
            title: copy.unknownArtist,
            metric: `${number(stats.total)} ${copy.releaseMetric}`,
            subtext: copy.unknownLabel,
          }],
    },
    {
      id: `dg-persona-${now + 4}`,
      type: 'persona',
      durationMs: 6000,
      kicker: copy.personaKicker,
      archetype,
      title: displayHandle,
      description: interpolate(copy.personaDescription, {
        count: number(stats.total),
        decade,
        vinylPercent,
      }),
      traits: [
        `${copy.vinylTrait}: ${vinylPercent}%`,
        `${copy.eraTrait}: ${decade}`,
        `${copy.collectionTrait}: ${number(stats.total)}`,
      ],
    },
    {
      id: `dg-summary-${now + 5}`,
      type: 'summary',
      durationMs: 7500,
      kicker: copy.summaryKicker,
      title: interpolate(copy.summaryTitle, { year }),
      handle: displayHandle,
      stats: [
        { label: copy.totalRecordsLabel, value: number(stats.total) },
        { label: copy.addedThisYearLabel, value: number(stats.addedThisYear) },
        { label: copy.topFormatLabel, value: copy[stats.topFormat].slice(0, 40) },
        { label: copy.oldestPressingLabel, value: oldest },
        { label: copy.topDecadeLabel, value: decade },
      ],
      footerNote: copy.csvFooter,
    },
  ];

  return WrapProjectSchema.parse({
    id: `discogs-${now}`,
    title: ownerHandle ? interpolate(copy.projectTitle, { handle: ownerHandle }) : copy.title,
    themeId,
    slides,
  });
}

function isDiscogsApiPage(value: unknown): value is DiscogsCollectionPage {
  if (!isRecord(value) || !Array.isArray(value.releases)) return false;
  if (value.pagination !== undefined && !isRecord(value.pagination)) return false;
  return value.releases.every((release) => {
    if (!isRecord(release)) return false;
    const info = release.basic_information;
    if (info === undefined) return true;
    if (!isRecord(info)) return false;
    for (const key of ['artists', 'labels', 'formats'] as const) {
      const entries = info[key];
      if (entries !== undefined && (
        !Array.isArray(entries) || !entries.every((entry) => isRecord(entry))
      )) return false;
    }
    return true;
  });
}

function mapApiRelease(
  value: DiscogsApiRelease,
  unknownArtist: string,
  unknownLabel: string,
  unknownFormat: string
): DiscogsReleaseRecord {
  const info = value.basic_information ?? {};
  const artists = (info.artists ?? [])
    .map((artist) => stringValue(artist.name))
    .filter(Boolean);
  const labels = (info.labels ?? [])
    .map((label) => stringValue(label.name))
    .filter(Boolean);
  const formats = (info.formats ?? []).flatMap((format) => [
    stringValue(format.name),
    ...(Array.isArray(format.descriptions) ? format.descriptions : []),
  ]).filter(Boolean);

  return {
    artist: artists.join(', ') || unknownArtist,
    title: stringValue(info.title) || 'Unknown release',
    label: labels.join(', ') || unknownLabel,
    format: formats.join(', ') || unknownFormat,
    releasedYear: numberValue(info.year),
    dateAdded: dateValue(stringValue(value.date_added)),
    rating: numberValue(value.rating),
    folder: stringValue(value.folder_name) || null,
  };
}

export async function fetchDiscogsWrap(
  rawUsername: string,
  themeId: ThemeId,
  locale: Locale = 'tr'
): Promise<WrapProject> {
  const messages = await loadLocaleMessages(locale);
  const copy = messages.discogs;
  const username = rawUsername.trim().replace(/^@/, '');
  if (!USERNAME_RE.test(username)) throw new Error(copy.invalidUsername);

  const records: DiscogsReleaseRecord[] = [];
  for (let page = 1; page <= MAX_API_PAGES; page++) {
    const url = `https://api.discogs.com/users/${encodeURIComponent(username)}/collection/folders/0/releases?per_page=${PAGE_SIZE}&page=${page}`;
    let response: Response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    } catch {
      throw new Error(copy.networkError);
    }

    if (response.status === 404) throw new Error(copy.notFound);
    if (response.status === 401 || response.status === 403) throw new Error(copy.privateCollection);
    if (response.status === 429) throw new Error(copy.rateLimit);
    if (!response.ok) throw new Error(interpolate(copy.apiError, { status: response.status }));

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new Error(interpolate(copy.apiError, { status: response.status }));
    }
    if (!isDiscogsApiPage(payload)) {
      throw new Error(interpolate(copy.apiError, { status: response.status }));
    }

    records.push(...payload.releases.map((release) => mapApiRelease(
      release,
      copy.unknownArtist,
      copy.unknownLabel,
      copy.other
    )));

    const totalPages = numberValue(payload.pagination?.pages);
    if (page >= MAX_API_PAGES || (totalPages !== null && page >= totalPages) ||
      (totalPages === null && payload.releases.length < PAGE_SIZE)) {
      break;
    }
  }

  if (records.length === 0) throw new Error(copy.emptyCollection);
  const project = buildDiscogsWrap(records, `@${username}`, themeId, locale, copy);
  const slides = project.slides.map((slide) =>
    slide.type === 'summary' ? { ...slide, footerNote: copy.apiFooter } : slide
  );
  return WrapProjectSchema.parse({ ...project, slides });
}
