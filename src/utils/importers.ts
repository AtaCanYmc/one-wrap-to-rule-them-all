import { WrapProjectSchema, type Slide, type ThemeId, type WrapProject } from '../schema/wrap.schema';
import type { Locale } from '../i18n/types';
import { loadLocaleMessages, TRANSLATIONS } from '../i18n/translations';
import { parseTemplatePackToProject } from './templatePack';
import { tryParseAiChatExport } from './aiChatImporters';
import {
  parseAppleHealthXml,
  tryParseDiscogsCsv,
  tryParseGoodreadsOrLetterboxd,
  tryParseSpotifyHistory,
  tryParseStravaCsv,
} from './connectors';

const MAX_IMPORT_BYTES = 20 * 1024 * 1024;

const STOPWORDS = new Set([
  'ama', 'ancak', 'artık', 'aslında', 'bana', 'bazı', 'belki', 'ben', 'beni', 'benim',
  'bir', 'biraz', 'biri', 'birkaç', 'biz', 'bize', 'bizi', 'bizim', 'böyle', 'bu',
  'bunu', 'bunun', 'burada', 'çok', 'çünkü', 'daha', 'dahi', 'değil', 'diye', 'en',
  'eğer', 'fakat', 'gibi', 'göre', 'hakkında', 'hala', 'hangi', 'hani', 'hatta',
  'hem', 'hep', 'hepsi', 'her', 'herkes', 'hiç', 'için', 'ile', 'ilgili', 'ise',
  'işte', 'kadar', 'karşı', 'kendi', 'kendini', 'keşke', 'kim', 'kime', 'kimi',
  'nasıl', 'neden', 'nerede', 'nereye', 'niye', 'olan', 'olarak', 'oldu', 'olduğu',
  'olduğunu', 'olmak', 'olmaz', 'olsa', 'olsun', 'olur', 'onlar', 'onu', 'onun',
  'orada', 'öyle', 'peki', 'sadece', 'sana', 'sanki', 'sen', 'seni', 'senin',
  'siz', 'size', 'sizi', 'sizin', 'sonra', 'şeyi', 'şimdi', 'şöyle', 'tabi', 'tamam',
  'tüm', 'üzere', 'vardı', 'varsa', 'veya', 'ya da', 'yani', 'yine', 'yok', 'zaten',
  'about', 'after', 'again', 'also', 'always', 'and', 'another', 'any', 'are',
  'because', 'been', 'before', 'being', 'between', 'both', 'but', 'came', 'come',
  'could', 'did', 'does', 'doing', 'done', 'down', 'each', 'even', 'every',
  'from', 'getting', 'going', 'good', 'great', 'had', 'has', 'have', 'having',
  'here', 'hers', 'him', 'his', 'how', 'into', 'just', 'know', 'like', 'little',
  'look', 'made', 'make', 'many', 'more', 'most', 'much', 'must', 'never', 'next',
  'now', 'only', 'other', 'our', 'out', 'over', 'really', 'right', 'said', 'same',
  'see', 'she', 'should', 'some', 'something', 'still', 'such', 'sure', 'take',
  'than', 'that', 'their', 'them', 'then', 'there', 'these', 'they', 'thing',
  'think', 'this', 'those', 'through', 'time', 'today', 'too', 'under', 'until',
  'very', 'want', 'was', 'way', 'well', 'were', 'what', 'when', 'where', 'which',
  'while', 'who', 'will', 'with', 'would', 'yeah', 'your', 'http', 'https',
]);

function parseCsvRecords(text: string, delimiter: string, invalidCsvMessage: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  let quoteClosed = false;

  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (inQuotes) {
      if (char === '"' && text[index + 1] === '"') {
        cell += '"';
        index++;
      } else if (char === '"') {
        inQuotes = false;
        quoteClosed = true;
      } else {
        cell += char;
      }
      continue;
    }

    if (quoteClosed && char !== delimiter && char !== '\r' && char !== '\n' && char !== ' ') {
      throw new Error(invalidCsvMessage);
    }
    if (char === '"' && cell.length === 0) {
      inQuotes = true;
      quoteClosed = false;
    } else if (char === delimiter) {
      row.push(cell.trim());
      cell = '';
      quoteClosed = false;
    } else if (char === '\r' || char === '\n') {
      if (char === '\r' && text[index + 1] === '\n') index++;
      row.push(cell.trim());
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
      cell = '';
      quoteClosed = false;
    } else {
      cell += char;
    }
  }

  if (inQuotes) throw new Error(invalidCsvMessage);
  row.push(cell.trim());
  if (row.some((value) => value.length > 0)) rows.push(row);
  return rows;
}

function detectCsvDelimiter(text: string): string {
  let commas = 0;
  let semicolons = 0;
  let inQuotes = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '"' && text[index + 1] === '"' && inQuotes) {
      index++;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes && (char === '\r' || char === '\n')) {
      break;
    } else if (!inQuotes && char === ',') {
      commas++;
    } else if (!inQuotes && char === ';') {
      semicolons++;
    }
  }
  return semicolons > commas ? ';' : ',';
}

function parseNumber(raw: string): number | null {
  const cleaned = raw.replace(/[^\d.,-]/g, '').trim();
  if (!cleaned || cleaned === '-') return null;

  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let normalized = cleaned;

  if (lastComma > lastDot) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (lastDot > lastComma && lastComma !== -1) {
    normalized = cleaned.replace(/,/g, '');
  } else if (lastComma !== -1 && lastDot === -1) {
    normalized = cleaned.replace(',', '.');
  }

  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function buildWrapFromRows(
  rows: Array<Record<string, string | number>>,
  title: string,
  themeId: ThemeId
): WrapProject {
  if (rows.length === 0) {
    throw new Error('Dosyada işlenecek satır bulunamadı.');
  }

  const keys = Object.keys(rows[0]);
  let numericKey: string | null = null;
  let labelKey: string | null = null;

  for (const key of keys) {
    let numericHits = 0;
    for (const row of rows.slice(0, 20)) {
      const val = row[key];
      if (typeof val === 'number' || (typeof val === 'string' && parseNumber(val) !== null)) {
        numericHits++;
      }
    }
    if (!numericKey && numericHits >= Math.ceil(Math.min(rows.length, 20) * 0.5)) {
      numericKey = key;
    } else if (!labelKey) {
      labelKey = key;
    }
  }

  if (!labelKey) labelKey = keys[0];

  const categoryTotals = new Map<string, number>();
  let totalSum = 0;
  let firstHalfSum = 0;
  let secondHalfSum = 0;
  const mid = Math.floor(rows.length / 2);

  rows.forEach((row, idx) => {
    const label = String(row[labelKey!] ?? 'Diğer').trim() || 'Diğer';
    const rawVal = numericKey ? row[numericKey] : 1;
    const num =
      typeof rawVal === 'number'
        ? rawVal
        : typeof rawVal === 'string'
          ? (parseNumber(rawVal) ?? 0)
          : 0;
    const magnitude = Math.abs(num);

    totalSum += magnitude;
    if (idx < mid) firstHalfSum += magnitude;
    else secondHalfSum += magnitude;

    categoryTotals.set(label, (categoryTotals.get(label) ?? 0) + (numericKey ? magnitude : 1));
  });

  const topItems = [...categoryTotals.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const maxTotal = Math.max(firstHalfSum, secondHalfSum, 1);
  const firstPct = Math.round((firstHalfSum / maxTotal) * 100);
  const secondPct = Math.round((secondHalfSum / maxTotal) * 100);
  const deltaPct =
    firstHalfSum > 0
      ? Math.round(((secondHalfSum - firstHalfSum) / firstHalfSum) * 100)
      : 0;

  const now = Date.now();
  const slides: Slide[] = [
    {
      id: `hero-${now}`,
      type: 'hero',
      durationMs: 5000,
      kicker: 'YEREL VERİ ÖZETİ',
      badge: 'CSV / JSON',
      title: title.slice(0, 120),
      subtitle: `${rows.length.toLocaleString('tr-TR')} kayıt tarayıcı içinde analiz edildi.`,
    },
    {
      id: `stat-${now + 1}`,
      type: 'big-stat',
      durationMs: 5500,
      kicker: numericKey ? numericKey.toUpperCase().slice(0, 40) : 'TOPLAM KAYIT',
      value: Math.round(numericKey ? totalSum : rows.length),
      unit: numericKey ? 'toplam' : 'satır',
      label: numericKey
        ? `${numericKey} sütunundaki mutlak toplam`
        : 'Tablodaki toplam kayıt sayısı',
    },
    {
      id: `comp-${now + 2}`,
      type: 'comparison',
      durationMs: 6000,
      kicker: 'DÖNEM KIYASI',
      title: 'İlk Yarı vs İkinci Yarı',
      beforeLabel: 'İlk Yarı',
      beforeValue: Math.round(firstHalfSum).toLocaleString('tr-TR'),
      afterLabel: 'İkinci Yarı',
      afterValue: Math.round(secondHalfSum).toLocaleString('tr-TR'),
      deltaLabel: `${deltaPct >= 0 ? '+' : ''}${deltaPct}%`,
      beforePercent: firstPct,
      afterPercent: secondPct,
    },
    {
      id: `list-${now + 3}`,
      type: 'top-list',
      durationMs: 6500,
      kicker: 'EN YÜKSEK 5',
      title: `${labelKey} Dağılımı`,
      items: topItems.map(([name, val], idx) => ({
        rank: idx + 1,
        title: name.slice(0, 75),
        metric: Math.round(val).toLocaleString('tr-TR'),
      })),
    },
    {
      id: `summary-${now + 4}`,
      type: 'summary',
      durationMs: 7500,
      kicker: 'ÖZET KARTI',
      title: title.slice(0, 120),
      handle: 'Yerel İçe Aktarım',
      stats: [
        { label: 'Kayıt', value: rows.length.toLocaleString('tr-TR') },
        { label: 'Zirve', value: (topItems[0]?.[0] ?? '-').slice(0, 18) },
        { label: 'Değişim', value: `${deltaPct >= 0 ? '+' : ''}${deltaPct}%` },
        { label: 'Gizlilik', value: '%100 Yerel' },
      ],
      footerNote: 'Veriler sunucuya gönderilmedi',
    },
  ];

  return WrapProjectSchema.parse({
    id: `import-${now}`,
    title: title.slice(0, 80),
    themeId,
    slides,
  });
}

export function parseTabularImport(
  text: string,
  filename: string,
  themeId: ThemeId,
  locale: Locale = 'tr'
): WrapProject {
  const trimmed = text.replace(/^\uFEFF/, '');
  if (!trimmed) {
    throw new Error('Boş dosya içe aktarılamaz.');
  }

  const baseTitle = filename.replace(/\.[^.]+$/, '') || 'İçe Aktarılan Veri';

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed) as unknown;
    const direct = WrapProjectSchema.safeParse(parsed);
    if (direct.success) {
      return direct.data;
    }
    const pack = parseTemplatePackToProject(parsed);
    if (pack) {
      return pack;
    }
    if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object') {
      const spotify = tryParseSpotifyHistory(parsed, themeId);
      if (spotify) return spotify;
      return buildWrapFromRows(
        parsed as Array<Record<string, string | number>>,
        baseTitle,
        themeId
      );
    }
    throw new Error('JSON formatı WrapProject veya nesne dizisi olmalıdır.');
  }

  const messages = TRANSLATIONS[locale];
  const records = parseCsvRecords(
    trimmed,
    detectCsvDelimiter(trimmed),
    messages.discogs.invalidCsv
  );
  if (records.length === 0) {
    throw new Error('CSV dosyası başlık ve en az bir veri satırı içermelidir.');
  }

  const headers = records[0].map((header, index) =>
    (index === 0 ? header.replace(/^\uFEFF/, '') : header) || `col_${index + 1}`
  );
  if (records.length < 2) {
    const emptyDiscogs = tryParseDiscogsCsv(headers, [], themeId, locale);
    if (emptyDiscogs) return emptyDiscogs;
    throw new Error('CSV dosyası başlık ve en az bir veri satırı içermelidir.');
  }

  const rows = records.slice(1, 10_001).map((cells) => {
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h] = cells[i] ?? '';
    });
    return row;
  });

  const specialized =
    tryParseDiscogsCsv(headers, rows, themeId, locale) ??
    tryParseGoodreadsOrLetterboxd(headers, rows, themeId) ??
    tryParseStravaCsv(headers, rows, themeId);
  if (specialized) return specialized;

  return buildWrapFromRows(rows, baseTitle, themeId);
}

export function parseWhatsAppExport(
  text: string,
  filename: string,
  themeId: ThemeId
): WrapProject {
  const lines = text.split(/\r?\n/);
  const patternBracket = /^\[?\d{1,2}[./-]\d{1,2}[./-]\d{2,4},?\s+(\d{1,2}):\d{2}(?::\d{2})?(?:\s?[AP]M)?]?\s*(?:-\s*)?([^:]+):\s*(.+)$/i;

  let totalMessages = 0;
  const senderCounts = new Map<string, number>();
  const hourCounts = new Array<number>(24).fill(0);
  const wordCounts = new Map<string, number>();

  for (const line of lines) {
    const match = line.match(patternBracket);
    if (!match) continue;

    const hour = Number(match[1]) % 24;
    const sender = match[2].trim();
    const message = match[3].trim();

    if (/omitted|medya dahil edilmedi|silindi|deleted/i.test(message)) continue;

    totalMessages++;
    hourCounts[hour]++;
    senderCounts.set(sender, (senderCounts.get(sender) ?? 0) + 1);

    const words = message.toLowerCase().match(/[\p{L}]{4,}/gu) ?? [];
    for (const w of words) {
      if (STOPWORDS.has(w)) continue;
      wordCounts.set(w, (wordCounts.get(w) ?? 0) + 1);
    }
  }

  if (totalMessages === 0) {
    throw new Error('Geçerli WhatsApp sohbet satırı bulunamadı.');
  }

  let peakHour = 0;
  for (let h = 1; h < 24; h++) {
    if (hourCounts[h] > hourCounts[peakHour]) peakHour = h;
  }

  const dayCount = hourCounts.slice(6, 18).reduce((a, b) => a + b, 0);
  const dayPct = Math.round((dayCount / totalMessages) * 100);
  const nightPct = 100 - dayPct;

  const topSenders = [...senderCounts.entries()].sort((a, b) => b[1] - a[1]);
  const topWords = [...wordCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const baseTitle = filename.replace(/\.[^.]+$/, '') || 'WhatsApp Sohbet Özeti';
  const now = Date.now();

  const slides: Slide[] = [
    {
      id: `hero-${now}`,
      type: 'hero',
      durationMs: 5000,
      kicker: 'SOHBET ANALİZİ',
      badge: 'WHATSAPP',
      title: baseTitle.slice(0, 120),
      subtitle: `${senderCounts.size} katılımcının sohbet geçmişi yerel olarak çözümlendi.`,
    },
    {
      id: `stat-${now + 1}`,
      type: 'big-stat',
      durationMs: 5500,
      kicker: 'MESAJ TRAFİĞİ',
      value: totalMessages,
      unit: 'mesaj',
      label: 'Sohbetteki toplam mesaj sayısı',
      comparison: `En aktif saat: ${String(peakHour).padStart(2, '0')}:00 (${hourCounts[peakHour]} mesaj)`,
    },
    {
      id: `comp-${now + 2}`,
      type: 'comparison',
      durationMs: 6000,
      kicker: 'AKTİF SAATLER',
      title: 'Gündüz vs Gece Mesajları',
      beforeLabel: 'Gündüz (06-18)',
      beforeValue: `%${dayPct}`,
      afterLabel: 'Gece (18-06)',
      afterValue: `%${nightPct}`,
      deltaLabel: `${String(peakHour).padStart(2, '0')}:00 Zirve`,
      beforePercent: dayPct,
      afterPercent: nightPct,
    },
    {
      id: `spark-${now + 10}`,
      type: 'sparkline',
      durationMs: 6000,
      kicker: 'SAATLİK RİTİM',
      title: '24 Saatlik Mesaj Yoğunluğu',
      headlineValue: hourCounts[peakHour].toLocaleString('tr-TR'),
      unit: 'mesaj',
      points: hourCounts,
      startLabel: '00:00',
      endLabel: '23:00',
      peakLabel: `Zirve ${String(peakHour).padStart(2, '0')}:00`,
      fillArea: true,
      smooth: true,
    },
  ];

  if (topWords.length > 0) {
    slides.push({
      id: `list-${now + 3}`,
      type: 'top-list',
      durationMs: 6500,
      kicker: 'KELİME BULUTU',
      title: 'En Çok Kullanılan Kelimeler',
      items: topWords.map(([word, count], idx) => ({
        rank: idx + 1,
        title: word,
        metric: `${count}x`,
      })),
    });
  }

  slides.push({
    id: `summary-${now + 4}`,
    type: 'summary',
    durationMs: 7500,
    kicker: 'SOHBET KARNESİ',
    title: baseTitle.slice(0, 120),
    handle: topSenders[0]?.[0]?.slice(0, 40) ?? 'Sohbet',
    stats: [
      { label: 'Mesaj', value: totalMessages.toLocaleString('tr-TR') },
      { label: 'Zirve Saat', value: `${String(peakHour).padStart(2, '0')}:00` },
      { label: 'En Çok Yazan', value: (topSenders[0]?.[0] ?? '-').slice(0, 16) },
      { label: 'Top Kelime', value: topWords[0]?.[0] ?? '-' },
    ],
    footerNote: 'Veriler tarayıcıdan dışarı çıkmadı',
  });

  return WrapProjectSchema.parse({
    id: `wa-${now}`,
    title: baseTitle.slice(0, 80),
    themeId,
    slides,
  });
}

export async function importFileToWrap(
  file: File,
  themeId: ThemeId,
  locale: Locale = 'tr'
): Promise<WrapProject> {
  const lower = file.name.toLowerCase();
  const messages = await loadLocaleMessages(locale);
  if (lower.endsWith('.json')) {
    if (file.size > 25 * 1024 * 1024) throw new Error(messages.aiChat.fileTooLarge);
    const text = await file.text();
    const aiChatProject = await tryParseAiChatExport(text, themeId, locale);
    if (aiChatProject) return aiChatProject;
    if (file.size > MAX_IMPORT_BYTES) throw new Error(messages.importTooLarge);
    return parseTabularImport(text, file.name, themeId, locale);
  }
  if (file.size > MAX_IMPORT_BYTES) {
    throw new Error(messages.importTooLarge);
  }
  const text = await file.text();
  if (lower.endsWith('.txt')) {
    return parseWhatsAppExport(text, file.name, themeId);
  }
  if (lower.endsWith('.xml')) {
    return parseAppleHealthXml(text, themeId);
  }
  return parseTabularImport(text, file.name, themeId, locale);
}
