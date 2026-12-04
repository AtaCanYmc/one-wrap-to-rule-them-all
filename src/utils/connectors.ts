import { WrapProjectSchema, type Slide, type ThemeId, type WrapProject } from '../schema/wrap.schema';
import { buildDiscogsWrap, type DiscogsCsvRow, type DiscogsReleaseRecord } from './discogsWrap';
import type { Locale } from '../i18n/types';

function parseDiscogsDate(value: string): Date | null {
  const parsed = new Date(value);
  return value.trim() && Number.isFinite(parsed.getTime()) ? parsed : null;
}

function parseDiscogsNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function tryParseDiscogsCsv(
  headers: string[],
  rows: Array<Record<string, string>>,
  themeId: ThemeId,
  locale: Locale = 'tr',
  filename?: string
): WrapProject | null {
  const normalizedHeaders = new Set(headers.map((header) => header.trim().toLowerCase()));
  const hasSignature =
    normalizedHeaders.has('artist') &&
    normalizedHeaders.has('title') &&
    normalizedHeaders.has('format') &&
    (normalizedHeaders.has('catalog#') ||
      normalizedHeaders.has('release_id') ||
      normalizedHeaders.has('date added'));
  if (!hasSignature) return null;

  const records = rows.map((row): DiscogsReleaseRecord => {
    const csvRow: DiscogsCsvRow = {
      Artist: row.Artist ?? '',
      Title: row.Title ?? '',
      Label: row.Label ?? '',
      Format: row.Format ?? '',
      Released: row.Released ?? '',
      'Date Added': row['Date Added'] ?? '',
      'Collection Rating': row['Collection Rating'] ?? '',
      Rating: row.Rating ?? '',
      Folder: row.Folder ?? '',
      CollectionFolder: row.CollectionFolder ?? '',
    };
    const year = parseDiscogsNumber(csvRow.Released);
    const rating = parseDiscogsNumber(csvRow['Collection Rating'] || csvRow.Rating);
    return {
      artist: csvRow.Artist.trim(),
      title: csvRow.Title.trim(),
      label: csvRow.Label.trim(),
      format: csvRow.Format.trim(),
      releasedYear: year !== null && Number.isInteger(year) ? year : null,
      dateAdded: parseDiscogsDate(csvRow['Date Added']),
      rating: rating !== null && rating >= 0 && rating <= 5 ? rating : null,
      folder: (csvRow.Folder || csvRow.CollectionFolder).trim() || null,
    };
  }).filter((record) => record.artist || record.title || record.label || record.format);

  const match = filename?.match(/^([a-z0-9._-]{1,50})-collection-/i);
  const handle = match ? `@${match[1]}` : '';
  return buildDiscogsWrap(records, handle, themeId, locale);
}

function computeLongestStreak(dateStrings: Iterable<string>): number {
  const days = [...new Set([...dateStrings].map((d) => d.slice(0, 10)).filter(Boolean))].sort();
  if (days.length === 0) return 0;

  let best = 1;
  let current = 1;
  for (let i = 1; i < days.length; i++) {
    const prev = Date.parse(days[i - 1]);
    const curr = Date.parse(days[i]);
    if (!Number.isNaN(prev) && !Number.isNaN(curr) && Math.round((curr - prev) / 86_400_000) === 1) {
      current++;
      if (current > best) best = current;
    } else {
      current = 1;
    }
  }
  return best;
}

export function tryParseSpotifyHistory(parsed: unknown, themeId: ThemeId): WrapProject | null {
  if (!Array.isArray(parsed) || parsed.length === 0) return null;
  const sample = parsed[0] as Record<string, unknown>;
  const isBasic = 'artistName' in sample && 'trackName' in sample && 'msPlayed' in sample;
  const isExtended =
    'master_metadata_album_artist_name' in sample &&
    'master_metadata_track_name' in sample &&
    'ms_played' in sample;

  if (!isBasic && !isExtended) return null;

  let totalMs = 0;
  let totalPlays = 0;
  const artistMs = new Map<string, number>();
  const trackCounts = new Map<string, number>();
  const seasons = [0, 0, 0, 0];
  const seasonNames = ['Kış', 'İlkbahar', 'Yaz', 'Sonbahar'];

  for (const raw of parsed) {
    const row = raw as Record<string, unknown>;
    const ms = Number(isExtended ? row.ms_played : row.msPlayed) || 0;
    const artist = String(
      (isExtended ? row.master_metadata_album_artist_name : row.artistName) ?? ''
    ).trim();
    const track = String(
      (isExtended ? row.master_metadata_track_name : row.trackName) ?? ''
    ).trim();
    const ts = String((isExtended ? row.ts : row.endTime) ?? '');

    if (ms < 5000 || !artist) continue;
    totalMs += ms;
    totalPlays++;
    artistMs.set(artist, (artistMs.get(artist) ?? 0) + ms);
    if (track) {
      const key = `${track} — ${artist}`;
      trackCounts.set(key, (trackCounts.get(key) ?? 0) + 1);
    }

    const d = new Date(ts);
    if (!Number.isNaN(d.getTime())) {
      const m = d.getMonth();
      const sIdx = m === 11 || m <= 1 ? 0 : m <= 4 ? 1 : m <= 7 ? 2 : 3;
      seasons[sIdx] += ms;
    }
  }

  if (totalPlays === 0) return null;

  const totalHours = Math.round(totalMs / 3_600_000);
  const topArtists = [...artistMs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topTrack = [...trackCounts.entries()].sort((a, b) => b[1] - a[1])[0];

  let peakIdx = 0;
  for (let i = 1; i < 4; i++) {
    if (seasons[i] > seasons[peakIdx]) peakIdx = i;
  }
  const avgSeason = totalMs / 4;
  const peakHours = Math.round(seasons[peakIdx] / 3_600_000);
  const avgHours = Math.max(1, Math.round(avgSeason / 3_600_000));
  const maxH = Math.max(peakHours, avgHours, 1);

  const now = Date.now();
  const slides: Slide[] = [
    {
      id: `sp-hero-${now}`,
      type: 'hero',
      durationMs: 5000,
      kicker: 'SPOTIFY GEÇMİŞİ',
      badge: 'SPOTIFY',
      title: `${totalPlays.toLocaleString('tr-TR')} parça dinlendi.`,
      subtitle: `${topArtists[0]?.[0] ?? 'Müzik'} yılın en çok çalınan sanatçısı oldu.`,
    },
    {
      id: `sp-stat-${now + 1}`,
      type: 'big-stat',
      durationMs: 5500,
      kicker: 'TOPLAM DİNLEME',
      value: totalHours,
      unit: 'saat',
      label: 'Müzikle geçirilen toplam süre',
      comparison: topTrack ? `Favori parça: ${topTrack[0].slice(0, 60)} (${topTrack[1]}x)` : undefined,
    },
    {
      id: `sp-comp-${now + 2}`,
      type: 'comparison',
      durationMs: 6000,
      kicker: 'MEVSİMSEL ZİRVE',
      title: `En Yoğun Mevsim: ${seasonNames[peakIdx]}`,
      beforeLabel: 'Mevsim Ortalaması',
      beforeValue: `${avgHours} sa`,
      afterLabel: seasonNames[peakIdx],
      afterValue: `${peakHours} sa`,
      deltaLabel: `+${Math.max(0, Math.round(((peakHours - avgHours) / avgHours) * 100))}%`,
      beforePercent: Math.round((avgHours / maxH) * 100),
      afterPercent: Math.round((peakHours / maxH) * 100),
    },
    {
      id: `sp-list-${now + 3}`,
      type: 'top-list',
      durationMs: 6500,
      kicker: 'TOP 5 SANATÇI',
      title: 'En Çok Dinlenenler',
      items: topArtists.map(([name, ms], idx) => ({
        rank: idx + 1,
        title: name.slice(0, 75),
        metric: `${Math.round(ms / 3_600_000)} sa`,
      })),
    },
    {
      id: `sp-summary-${now + 4}`,
      type: 'summary',
      durationMs: 7500,
      kicker: 'SPOTIFY ÖZETİ',
      title: 'Dinleme Karnesi',
      handle: 'Spotify History',
      stats: [
        { label: 'Dinleme', value: `${totalHours} sa` },
        { label: 'Parça', value: totalPlays.toLocaleString('tr-TR') },
        { label: '#1 Sanatçı', value: (topArtists[0]?.[0] ?? '-').slice(0, 18) },
        { label: 'Zirve Mevsim', value: seasonNames[peakIdx] },
      ],
      footerNote: 'Tarayıcıda yerel olarak analiz edildi',
    },
  ];

  return WrapProjectSchema.parse({
    id: `spotify-${now}`,
    title: 'Spotify Dinleme Özeti',
    themeId,
    slides,
  });
}

export function tryParseGoodreadsOrLetterboxd(
  headers: string[],
  rows: Array<Record<string, string>>,
  themeId: ThemeId
): WrapProject | null {
  const headerSet = new Set(headers);
  const now = Date.now();

  if (headerSet.has('Book Id') && headerSet.has('Author') && headerSet.has('Title')) {
    const readRows = headerSet.has('Exclusive Shelf')
      ? rows.filter((r) => (r['Exclusive Shelf'] || '').toLowerCase() === 'read')
      : rows;
    const active = readRows.length > 0 ? readRows : rows;

    let totalPages = 0;
    let fiveStars = 0;
    const authorCounts = new Map<string, number>();

    for (const r of active) {
      const pages = Number(r['Number of Pages']) || 0;
      totalPages += pages;
      if (Number(r['My Rating']) >= 5) fiveStars++;
      const author = (r['Author'] || '').trim();
      if (author) authorCounts.set(author, (authorCounts.get(author) ?? 0) + 1);
    }

    const topAuthors = [...authorCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const fivePct = Math.round((fiveStars / active.length) * 100);

    return WrapProjectSchema.parse({
      id: `goodreads-${now}`,
      title: 'Goodreads Okuma Özeti',
      themeId,
      slides: [
        {
          id: `gr-hero-${now}`,
          type: 'hero',
          durationMs: 5000,
          kicker: 'OKUMA GÜNLÜĞÜ',
          badge: 'GOODREADS',
          title: `${active.length} kitap tamamlandı.`,
          subtitle: `${totalPages.toLocaleString('tr-TR')} sayfa yerel olarak analiz edildi.`,
        },
        {
          id: `gr-stat-${now + 1}`,
          type: 'big-stat',
          durationMs: 5500,
          kicker: 'SAYFA TOPLAMI',
          value: totalPages,
          unit: 'sayfa',
          label: `${active.length} kitaptaki toplam okuma hacmi`,
          comparison: `5 yıldızlı favoriler: %${fivePct}`,
        },
        {
          id: `gr-list-${now + 2}`,
          type: 'top-list',
          durationMs: 6500,
          kicker: 'YAZARLAR',
          title: 'En Çok Okunan Yazarlar',
          items: topAuthors.map(([author, count], idx) => ({
            rank: idx + 1,
            title: author.slice(0, 75),
            metric: `${count} kitap`,
          })),
        },
        {
          id: `gr-summary-${now + 3}`,
          type: 'summary',
          durationMs: 7500,
          kicker: 'OKUMA KARNESİ',
          title: 'Goodreads Özeti',
          handle: 'Kitaplık',
          stats: [
            { label: 'Kitap', value: String(active.length) },
            { label: 'Sayfa', value: totalPages.toLocaleString('tr-TR') },
            { label: '5 Yıldız', value: `${fiveStars}` },
            { label: '#1 Yazar', value: (topAuthors[0]?.[0] ?? '-').slice(0, 18) },
          ],
          footerNote: 'Veriler tarayıcıdan dışarı çıkmadı',
        },
      ],
    });
  }

  if (
    headerSet.has('Letterboxd URI') ||
    (headerSet.has('Name') && headerSet.has('Year') && headerSet.has('Rating'))
  ) {
    const rated = rows.filter((r) => Number(r['Rating']) > 0);
    const avgRating =
      rated.length > 0
        ? (rated.reduce((s, r) => s + Number(r['Rating']), 0) / rated.length).toFixed(1)
        : '-';
    const topFilms = [...rows]
      .sort((a, b) => (Number(b['Rating']) || 0) - (Number(a['Rating']) || 0))
      .slice(0, 5);

    return WrapProjectSchema.parse({
      id: `letterboxd-${now}`,
      title: 'Letterboxd Film Özeti',
      themeId,
      slides: [
        {
          id: `lb-hero-${now}`,
          type: 'hero',
          durationMs: 5000,
          kicker: 'SİNEMA GÜNLÜĞÜ',
          badge: 'LETTERBOXD',
          title: `${rows.length} film izlendi.`,
          subtitle: `Ortalama puanın: ${avgRating} / 5.`,
        },
        {
          id: `lb-stat-${now + 1}`,
          type: 'big-stat',
          durationMs: 5500,
          kicker: 'İZLENEN FİLM',
          value: rows.length,
          unit: 'film',
          label: 'Listendeki toplam film sayısı',
          comparison: `${rated.length} film puanlandı`,
        },
        {
          id: `lb-list-${now + 2}`,
          type: 'top-list',
          durationMs: 6500,
          kicker: 'EN YÜKSEK PUANLILAR',
          title: 'Öne Çıkan Filmler',
          items: topFilms.map((f, idx) => ({
            rank: idx + 1,
            title: (f['Name'] || 'Film').slice(0, 75),
            metric: f['Rating'] ? `${f['Rating']} ★` : f['Year'] || '-',
          })),
        },
        {
          id: `lb-summary-${now + 3}`,
          type: 'summary',
          durationMs: 7500,
          kicker: 'SİNEMA KARNESİ',
          title: 'Letterboxd Özeti',
          handle: 'Film Günlüğü',
          stats: [
            { label: 'Film', value: String(rows.length) },
            { label: 'Ort. Puan', value: `${avgRating} ★` },
            { label: 'Puanlanan', value: String(rated.length) },
            { label: 'Favori', value: (topFilms[0]?.['Name'] ?? '-').slice(0, 18) },
          ],
          footerNote: 'Veriler tarayıcıdan dışarı çıkmadı',
        },
      ],
    });
  }

  return null;
}

export function tryParseStravaCsv(
  headers: string[],
  rows: Array<Record<string, string>>,
  themeId: ThemeId
): WrapProject | null {
  const headerSet = new Set(headers);
  if (!headerSet.has('Activity Type') || !headerSet.has('Distance')) return null;

  let totalKm = 0;
  let totalElev = 0;
  const typeCounts = new Map<string, number>();
  const dates: string[] = [];

  for (const r of rows) {
    const dist = Number(String(r['Distance'] || '0').replace(',', '.')) || 0;
    totalKm += dist > 500 ? dist / 1000 : dist;
    totalElev += Number(String(r['Elevation Gain'] || '0').replace(',', '.')) || 0;
    const act = (r['Activity Type'] || 'Workout').trim();
    typeCounts.set(act, (typeCounts.get(act) ?? 0) + 1);
    if (r['Activity Date']) dates.push(r['Activity Date']);
  }

  const streak = computeLongestStreak(dates);
  const topTypes = [...typeCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const now = Date.now();

  return WrapProjectSchema.parse({
    id: `strava-${now}`,
    title: 'Strava Aktivite Özeti',
    themeId,
    slides: [
      {
        id: `st-hero-${now}`,
        type: 'hero',
        durationMs: 5000,
        kicker: 'ANTRENMAN ÖZETİ',
        badge: 'STRAVA',
        title: `${Math.round(totalKm).toLocaleString('tr-TR')} km yol kat edildi.`,
        subtitle: `${rows.length} aktivite ve ${Math.round(totalElev).toLocaleString('tr-TR')} m tırmanış.`,
      },
      {
        id: `st-stat-${now + 1}`,
        type: 'big-stat',
        durationMs: 5500,
        kicker: 'TOPLAM MESAFE',
        value: Math.round(totalKm),
        unit: 'km',
        label: 'Kaydedilen toplam mesafe',
        comparison: `En uzun seri: ${streak} gün`,
      },
      {
        id: `st-list-${now + 2}`,
        type: 'top-list',
        durationMs: 6500,
        kicker: 'BRANŞLAR',
        title: 'Aktivite Dağılımı',
        items: topTypes.map(([name, count], idx) => ({
          rank: idx + 1,
          title: name.slice(0, 75),
          metric: `${count}x`,
        })),
      },
      {
        id: `st-summary-${now + 3}`,
        type: 'summary',
        durationMs: 7500,
        kicker: 'SPOR KARNESİ',
        title: 'Strava Özeti',
        handle: 'Atlet',
        stats: [
          { label: 'Mesafe', value: `${Math.round(totalKm)} km` },
          { label: 'Tırmanış', value: `${Math.round(totalElev)} m` },
          { label: 'Aktivite', value: String(rows.length) },
          { label: 'En Uzun Seri', value: `${streak} gün` },
        ],
        footerNote: 'Veriler tarayıcıdan dışarı çıkmadı',
      },
    ],
  });
}

export function parseAppleHealthXml(xmlText: string, themeId: ThemeId): WrapProject {
  const workoutRegex = /<Workout\b([^>]+)>/g;
  let totalWorkouts = 0;
  let totalKm = 0;
  const typeCounts = new Map<string, number>();
  const dates: string[] = [];

  for (const match of xmlText.matchAll(workoutRegex)) {
    const attrs = match[1];
    totalWorkouts++;

    const typeMatch = attrs.match(/workoutActivityType="([^"]+)"/);
    const rawType = typeMatch ? typeMatch[1].replace(/^HKWorkoutActivityType/, '') : 'Workout';
    typeCounts.set(rawType, (typeCounts.get(rawType) ?? 0) + 1);

    const distMatch = attrs.match(/totalDistance="([\d.]+)"/);
    if (distMatch) totalKm += Number(distMatch[1]) || 0;

    const dateMatch = attrs.match(/startDate="([^"]+)"/);
    if (dateMatch) dates.push(dateMatch[1]);
  }

  if (totalWorkouts === 0) {
    throw new Error('XML dosyasında Apple Health Workout kaydı bulunamadı.');
  }

  const streak = computeLongestStreak(dates);
  const topTypes = [...typeCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const now = Date.now();

  return WrapProjectSchema.parse({
    id: `health-${now}`,
    title: 'Apple Health Özeti',
    themeId,
    slides: [
      {
        id: `ah-hero-${now}`,
        type: 'hero',
        durationMs: 5000,
        kicker: 'SAĞLIK & HAREKET',
        badge: 'APPLE HEALTH',
        title: `${totalWorkouts.toLocaleString('tr-TR')} antrenman tamamlandı.`,
        subtitle: `${Math.round(totalKm).toLocaleString('tr-TR')} km toplam mesafe.`,
      },
      {
        id: `ah-stat-${now + 1}`,
        type: 'big-stat',
        durationMs: 5500,
        kicker: 'AKTİF SERİ',
        value: streak,
        unit: 'gün',
        label: 'Kesintisiz en uzun antrenman serisi',
        comparison: `Toplam mesafe: ${Math.round(totalKm)} km`,
      },
      {
        id: `ah-list-${now + 2}`,
        type: 'top-list',
        durationMs: 6500,
        kicker: 'ANTRENMAN TÜRLERİ',
        title: 'En Sık Yapılanlar',
        items: topTypes.map(([name, count], idx) => ({
          rank: idx + 1,
          title: name.slice(0, 75),
          metric: `${count}x`,
        })),
      },
      {
        id: `ah-summary-${now + 3}`,
        type: 'summary',
        durationMs: 7500,
        kicker: 'HAREKET KARNESİ',
        title: 'Apple Health Özeti',
        handle: 'Sağlık',
        stats: [
          { label: 'Antrenman', value: String(totalWorkouts) },
          { label: 'Mesafe', value: `${Math.round(totalKm)} km` },
          { label: 'Seri', value: `${streak} gün` },
          { label: 'Favori', value: (topTypes[0]?.[0] ?? '-').slice(0, 18) },
        ],
        footerNote: 'Veriler tarayıcıdan dışarı çıkmadı',
      },
    ],
  });
}
