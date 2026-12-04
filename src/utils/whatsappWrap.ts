import { WrapProjectSchema, type Slide, type ThemeId, type WrapProject } from '../schema/wrap.schema';
import type { Locale } from '../i18n/types';
import {
  formatDuration,
  formatMonthLabel,
  formatShortDate,
  formatWhatsAppTemplate,
  getWeekdayNames,
  getWhatsAppCopy,
} from '../i18n/whatsappWrap';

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
  'omitted', 'deleted', 'silindi', 'medya', 'dahil', 'edilmedi', 'edited', 'düzenlendi',
]);

const HEADER_RE =
  /^\[?(\d{1,4})([./-])(\d{1,2})\2(\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*([AP]M))?\]?(?:\s*-\s*|\s+)([^:]+?):\s*(.*)$/i;
const SYSTEM_LINE_RE =
  /^\[?\d{1,4}[./-]\d{1,2}[./-]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?\]?(?:\s*-\s*|\s+).+$/i;
const MEDIA_RE =
  /^(?:<media omitted>|(?:image|video|audio|sticker|gif|document|contact card)\s+omitted|(?:medya|görüntü|video|ses|çıkartma|belge)\s+dahil edilmedi|null)$/i;
const DELETED_RE =
  /^(?:this message was deleted|you deleted this message|bu mesaj silindi|bu mesajı sildiniz)\.?$/i;
const EMOJI_RE = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu;
const URL_RE = /(?:https?:\/\/|www\.)\S+/gi;

const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;
const MIN_REPLY_MS = 1000;
const MAX_REPLY_MS = 6 * 60 * 60 * 1000;

interface RawMessage {
  p1: number;
  p2: number;
  p3: number;
  sep: string;
  hour: number;
  minute: number;
  ampm?: string;
  sender: string;
  text: string;
}

interface ParsedMessage {
  date: Date | null;
  hour: number;
  sender: string;
  text: string;
  isMedia: boolean;
}

type DateOrder = 'DMY' | 'MDY' | 'YMD';

function normalizeLine(line: string): string {
  return line
    .replace(/[\uFEFF\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/[\u202F\u00A0]/g, ' ');
}

function to24Hour(hour: number, ampm?: string): number {
  if (!ampm) return hour % 24;
  const upper = ampm.toUpperCase();
  if (upper === 'AM') return hour === 12 ? 0 : hour % 12;
  return hour === 12 ? 12 : (hour % 12) + 12;
}

function detectDateOrder(raws: RawMessage[]): DateOrder {
  let hasDot = false;
  let hasAmPm = false;
  for (const r of raws) {
    if (r.p1 >= 1000) return 'YMD';
    if (r.p1 > 12) return 'DMY';
    if (r.p2 > 12) return 'MDY';
    if (r.sep === '.') hasDot = true;
    if (r.ampm) hasAmPm = true;
  }
  if (hasDot) return 'DMY';
  if (hasAmPm) return 'MDY';
  return 'DMY';
}

function resolveDate(raw: RawMessage, order: DateOrder, hour24: number): Date | null {
  let year: number;
  let month: number;
  let day: number;
  if (order === 'YMD') {
    year = raw.p1;
    month = raw.p2;
    day = raw.p3;
  } else if (order === 'MDY') {
    month = raw.p1;
    day = raw.p2;
    year = raw.p3;
  } else {
    day = raw.p1;
    month = raw.p2;
    year = raw.p3;
  }
  if (year < 100) year += year < 70 ? 2000 : 1900;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const d = new Date(year, month - 1, day, hour24, raw.minute, 0, 0);
  if (Number.isNaN(d.getTime()) || d.getMonth() !== month - 1) return null;
  return d;
}

function toDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toMonthKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function cleanChatTitle(filename: string, fallback: string): string {
  const stripped = filename
    .replace(/\.[^.]+$/, '')
    .replace(/^WhatsApp (?:Chat with|Sohbeti -|Chat -)\s*/i, '')
    .trim();
  if (!stripped || /^_?chat$/i.test(stripped)) return fallback;
  return stripped.slice(0, 120);
}

function computeLongestStreak(sortedDayKeys: string[]): number {
  if (sortedDayKeys.length === 0) return 0;
  let best = 1;
  let current = 1;
  for (let i = 1; i < sortedDayKeys.length; i++) {
    const prev = Date.parse(`${sortedDayKeys[i - 1]}T00:00:00Z`);
    const curr = Date.parse(`${sortedDayKeys[i]}T00:00:00Z`);
    if (curr - prev === 86_400_000) {
      current++;
      if (current > best) best = current;
    } else {
      current = 1;
    }
  }
  return best;
}

function quantizeHeatmap(grid: number[]): number[] {
  const maxVal = Math.max(...grid, 0);
  if (maxVal === 0) return grid.map(() => 0);
  return grid.map((v) => {
    if (v === 0) return 0;
    const ratio = v / maxVal;
    if (ratio <= 0.25) return 1;
    if (ratio <= 0.5) return 2;
    if (ratio <= 0.75) return 3;
    return 4;
  });
}

function topEntryForMap(map: Map<string, number> | undefined): [string, number] | null {
  if (!map || map.size === 0) return null;
  let best: [string, number] | null = null;
  for (const entry of map.entries()) {
    if (!best || entry[1] > best[1]) best = entry;
  }
  return best;
}

export function parseWhatsAppExport(
  text: string,
  filename: string,
  themeId: ThemeId,
  locale: Locale = 'tr'
): WrapProject {
  const copy = getWhatsAppCopy(locale);
  const numLocale = locale === 'tr' ? 'tr-TR' : 'en-US';
  const lines = text.split(/\r?\n/);

  const rawMessages: RawMessage[] = [];
  for (const rawLine of lines) {
    const line = normalizeLine(rawLine);
    const match = line.match(HEADER_RE);
    if (match) {
      rawMessages.push({
        p1: Number(match[1]),
        sep: match[2],
        p2: Number(match[3]),
        p3: Number(match[4]),
        hour: Number(match[5]),
        minute: Number(match[6]),
        ampm: match[7],
        sender: match[8].trim(),
        text: match[9].trim(),
      });
    } else if (rawMessages.length > 0 && line.trim() !== '' && !SYSTEM_LINE_RE.test(line)) {
      const prev = rawMessages[rawMessages.length - 1];
      if (prev.text.length < 4000) {
        prev.text = prev.text ? `${prev.text}\n${line.trim()}` : line.trim();
      }
    }
  }

  const dateOrder = detectDateOrder(rawMessages);
  const parsed: ParsedMessage[] = [];
  for (const raw of rawMessages) {
    const trimmed = raw.text.trim();
    if (!trimmed || DELETED_RE.test(trimmed)) continue;
    const hour24 = to24Hour(raw.hour, raw.ampm);
    const date = resolveDate(raw, dateOrder, hour24);
    const isMedia = MEDIA_RE.test(trimmed);
    parsed.push({ date, hour: hour24, sender: raw.sender, text: trimmed, isMedia });
  }

  if (parsed.length === 0) {
    throw new Error(copy.noValidMessages);
  }

  const totalMessages = parsed.length;
  let totalWords = 0;
  let mediaCount = 0;
  const hourCounts = new Array<number>(24).fill(0);
  const weekdayCounts = new Array<number>(7).fill(0);
  const weeklyHourGrid = new Array<number>(7 * 24).fill(0);
  const dayCounts = new Map<string, number>();
  const monthCounts = new Map<string, number>();
  const senderStats = new Map<string, { messages: number; words: number; starters: number }>();
  const wordCounts = new Map<string, number>();
  const wordBySender = new Map<string, Map<string, number>>();
  const emojiCounts = new Map<string, number>();
  const emojiBySender = new Map<string, Map<string, number>>();
  const replyDurationsSec: number[] = [];

  let prevMsg: ParsedMessage | null = null;
  let firstDate: Date | null = null;
  let lastDate: Date | null = null;

  for (const msg of parsed) {
    hourCounts[msg.hour]++;

    let sStat = senderStats.get(msg.sender);
    if (!sStat) {
      sStat = { messages: 0, words: 0, starters: 0 };
      senderStats.set(msg.sender, sStat);
    }
    sStat.messages++;

    if (msg.date) {
      if (!firstDate || msg.date < firstDate) firstDate = msg.date;
      if (!lastDate || msg.date > lastDate) lastDate = msg.date;

      const dayKey = toDayKey(msg.date);
      dayCounts.set(dayKey, (dayCounts.get(dayKey) ?? 0) + 1);
      const monthKey = toMonthKey(msg.date);
      monthCounts.set(monthKey, (monthCounts.get(monthKey) ?? 0) + 1);

      // Monday = 0 .. Sunday = 6
      const monIdx = (msg.date.getDay() + 6) % 7;
      weekdayCounts[monIdx]++;
      weeklyHourGrid[monIdx * 24 + msg.hour]++;

      if (!prevMsg || !prevMsg.date || msg.date.getTime() - prevMsg.date.getTime() >= FOUR_HOURS_MS) {
        sStat.starters++;
      } else if (prevMsg.sender !== msg.sender) {
        const diffMs = msg.date.getTime() - prevMsg.date.getTime();
        if (diffMs >= MIN_REPLY_MS && diffMs <= MAX_REPLY_MS) {
          replyDurationsSec.push(diffMs / 1000);
        }
      }
    }

    if (msg.isMedia) {
      mediaCount++;
    } else {
      const cleanedText = msg.text.replace(URL_RE, ' ');
      const words = cleanedText.toLowerCase().match(/[\p{L}]{4,}/gu) ?? [];
      totalWords += words.length;
      sStat.words += words.length;

      for (const w of words) {
        if (STOPWORDS.has(w)) continue;
        wordCounts.set(w, (wordCounts.get(w) ?? 0) + 1);
        let senderMap = wordBySender.get(w);
        if (!senderMap) {
          senderMap = new Map<string, number>();
          wordBySender.set(w, senderMap);
        }
        senderMap.set(msg.sender, (senderMap.get(msg.sender) ?? 0) + 1);
      }

      const emojis = msg.text.match(EMOJI_RE) ?? [];
      for (const e of emojis) {
        emojiCounts.set(e, (emojiCounts.get(e) ?? 0) + 1);
        let senderMap = emojiBySender.get(e);
        if (!senderMap) {
          senderMap = new Map<string, number>();
          emojiBySender.set(e, senderMap);
        }
        senderMap.set(msg.sender, (senderMap.get(msg.sender) ?? 0) + 1);
      }
    }

    prevMsg = msg;
  }

  let peakHour = 0;
  for (let h = 1; h < 24; h++) {
    if (hourCounts[h] > hourCounts[peakHour]) peakHour = h;
  }

  const dayCount = hourCounts.slice(6, 18).reduce((a, b) => a + b, 0);
  const dayPct = Math.round((dayCount / totalMessages) * 100);
  const nightPct = 100 - dayPct;

  const sortedSenders = [...senderStats.entries()].sort((a, b) => b[1].messages - a[1].messages);
  const topWords = [...wordCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topEmojis = [...emojiCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const sortedDayKeys = [...dayCounts.keys()].sort();
  const activeDays = sortedDayKeys.length;
  const longestStreak = computeLongestStreak(sortedDayKeys);
  const msgsPerActiveDay = activeDays > 0 ? Math.round(totalMessages / activeDays) : totalMessages;

  let peakDayKey = sortedDayKeys[0] ?? '';
  let peakDayCount = 0;
  for (const [k, v] of dayCounts.entries()) {
    if (v > peakDayCount) {
      peakDayCount = v;
      peakDayKey = k;
    }
  }

  let medianReplySec: number | null = null;
  if (replyDurationsSec.length >= 2) {
    replyDurationsSec.sort((a, b) => a - b);
    const mid = Math.floor(replyDurationsSec.length / 2);
    medianReplySec =
      replyDurationsSec.length % 2 === 0
        ? (replyDurationsSec[mid - 1] + replyDurationsSec[mid]) / 2
        : replyDurationsSec[mid];
  }

  const baseTitle = cleanChatTitle(filename, copy.fallbackTitle);
  const now = Date.now();
  const slides: Slide[] = [];

  // 1. Hero
  const heroSubtitle =
    firstDate && lastDate
      ? formatWhatsAppTemplate(copy.heroSubtitleWithDates, {
          start: formatShortDate(firstDate, locale),
          end: formatShortDate(lastDate, locale),
          participants: senderStats.size,
        })
      : formatWhatsAppTemplate(copy.heroSubtitleNoDates, {
          participants: senderStats.size,
        });

  slides.push({
    id: `hero-${now}`,
    type: 'hero',
    durationMs: 5000,
    kicker: copy.heroKicker,
    badge: 'WHATSAPP',
    title: baseTitle,
    subtitle: heroSubtitle,
  });

  // 2. Pre-reveal Quiz (when >= 10 messages)
  if (totalMessages >= 10) {
    const low = Math.max(1, Math.round(totalMessages * 0.55));
    const high = Math.round(totalMessages * 1.45);
    slides.push({
      id: `quiz-${now + 12}`,
      type: 'quiz',
      durationMs: 6500,
      kicker: locale === 'tr' ? 'TAHMİN ET' : 'QUICK GUESS',
      question:
        locale === 'tr'
          ? 'Bu sohbette toplam kaç mesaj atıldı?'
          : 'How many total messages are in this chat?',
      options: [
        low.toLocaleString(numLocale),
        totalMessages.toLocaleString(numLocale),
        high.toLocaleString(numLocale),
      ],
      correctIndex: 1,
      revealValue: `${totalMessages.toLocaleString(numLocale)} ${copy.trafficUnit}`,
      revealNote: copy.trafficLabel,
    });
  }

  // 2. Total Messages & Tempo
  const mediaSuffix =
    mediaCount > 0
      ? formatWhatsAppTemplate(copy.trafficMediaSuffix, {
          count: mediaCount.toLocaleString(numLocale),
        })
      : '';

  slides.push({
    id: `stat-${now + 1}`,
    type: 'big-stat',
    durationMs: 5500,
    kicker: copy.trafficKicker,
    value: totalMessages,
    unit: copy.trafficUnit,
    label: copy.trafficLabel,
    comparison: formatWhatsAppTemplate(copy.trafficComparison, {
      perDay: msgsPerActiveDay.toLocaleString(numLocale),
      words: totalWords.toLocaleString(numLocale),
      media: mediaSuffix,
    }).slice(0, 400),
  });

  // 3. Participant Balance (2-person DM vs 3+ group)
  if (sortedSenders.length === 2) {
    const [s1Name, s1] = sortedSenders[0];
    const [s2Name, s2] = sortedSenders[1];
    const s1Pct = Math.round((s1.messages / totalMessages) * 100);
    const s2Pct = 100 - s1Pct;
    const w1 = s1.messages > 0 ? Math.round(s1.words / s1.messages) : 0;
    const w2 = s2.messages > 0 ? Math.round(s2.words / s2.messages) : 0;
    const totalStarters = s1.starters + s2.starters;
    const starterLeader = s1.starters >= s2.starters ? s1Name : s2Name;
    const starterPct =
      totalStarters > 0
        ? Math.round((Math.max(s1.starters, s2.starters) / totalStarters) * 100)
        : 0;

    slides.push({
      id: `duel-${now + 2}`,
      type: 'comparison',
      durationMs: 6000,
      kicker: copy.participantsKicker,
      title: copy.duelTitle,
      beforeLabel: s1Name.slice(0, 60),
      beforeValue: s1.messages.toLocaleString(numLocale),
      afterLabel: s2Name.slice(0, 60),
      afterValue: s2.messages.toLocaleString(numLocale),
      deltaLabel: formatWhatsAppTemplate(copy.duelDelta, { pct: s1Pct }).slice(0, 40),
      beforePercent: s1Pct,
      afterPercent: s2Pct,
      footnote:
        totalStarters > 0
          ? formatWhatsAppTemplate(copy.duelFootnoteWithStarter, {
              w1,
              w2,
              starterPct,
              starter: starterLeader.slice(0, 32),
            }).slice(0, 240)
          : formatWhatsAppTemplate(copy.duelFootnote, { w1, w2 }).slice(0, 240),
    });
  } else if (sortedSenders.length >= 3) {
    slides.push({
      id: `senders-${now + 2}`,
      type: 'top-list',
      durationMs: 6500,
      kicker: copy.participantsKicker,
      title: copy.topSendersTitle,
      items: sortedSenders.slice(0, 5).map(([name, stat], idx) => {
        const pct = Math.round((stat.messages / totalMessages) * 100);
        const avgW = stat.messages > 0 ? Math.round(stat.words / stat.messages) : 0;
        return {
          rank: idx + 1,
          title: name.slice(0, 80),
          metric: stat.messages.toLocaleString(numLocale),
          subtext: formatWhatsAppTemplate(copy.topSenderSubtext, {
            pct,
            avgWords: avgW,
          }).slice(0, 120),
        };
      }),
    });
  }

  // 4. Longest Streak & Peak Day
  if (activeDays >= 2) {
    const peakDateFormatted = peakDayKey
      ? formatShortDate(new Date(`${peakDayKey}T12:00:00`), locale)
      : '-';
    const replySuffix =
      medianReplySec !== null
        ? formatWhatsAppTemplate(copy.streakReplySuffix, {
            reply: formatDuration(medianReplySec, locale),
          })
        : '';

    slides.push({
      id: `streak-${now + 3}`,
      type: 'big-stat',
      durationMs: 5500,
      kicker: copy.streakKicker,
      value: longestStreak,
      unit: copy.streakUnit,
      label: copy.streakLabel,
      comparison: formatWhatsAppTemplate(copy.streakComparison, {
        peakDate: peakDateFormatted,
        peakCount: peakDayCount.toLocaleString(numLocale),
        reply: replySuffix,
      }).slice(0, 400),
    });
  }

  const weekdayNames = getWeekdayNames(locale);

  // 5. Weekly 7x24 Heatmap
  if (firstDate) {
    let peakGridIdx = 0;
    for (let i = 1; i < weeklyHourGrid.length; i++) {
      if (weeklyHourGrid[i] > weeklyHourGrid[peakGridIdx]) peakGridIdx = i;
    }
    const peakDayIdx = Math.floor(peakGridIdx / 24);
    const peakGridHour = peakGridIdx % 24;

    slides.push({
      id: `heatmap-${now + 4}`,
      type: 'heatmap',
      durationMs: 6500,
      kicker: copy.heatmapKicker,
      title: copy.heatmapTitle,
      subtitle: copy.heatmapSubtitle,
      variant: 'weekly-hours',
      columns: 24,
      rows: 7,
      levels: quantizeHeatmap(weeklyHourGrid),
      peakCell: {
        index: peakGridIdx,
        label: formatWhatsAppTemplate(copy.heatmapPeakLabel, {
          day: weekdayNames[peakDayIdx] ?? '',
          hour: String(peakGridHour).padStart(2, '0'),
          count: weeklyHourGrid[peakGridIdx].toLocaleString(numLocale),
        }).slice(0, 80),
      },
      legendLow: copy.heatmapLow,
      legendHigh: copy.heatmapHigh,
      footnote: formatWhatsAppTemplate(copy.heatmapFootnote, {
        activeDays: activeDays.toLocaleString(numLocale),
      }).slice(0, 140),
    });
  }

  // 6. Day vs Night
  slides.push({
    id: `comp-${now + 5}`,
    type: 'comparison',
    durationMs: 6000,
    kicker: copy.dayNightKicker,
    title: copy.dayNightTitle,
    beforeLabel: copy.dayLabel,
    beforeValue: `%${dayPct}`,
    afterLabel: copy.nightLabel,
    afterValue: `%${nightPct}`,
    deltaLabel: formatWhatsAppTemplate(copy.dayNightDelta, {
      hour: String(peakHour).padStart(2, '0'),
    }).slice(0, 40),
    beforePercent: dayPct,
    afterPercent: nightPct,
  });

  // 7. Weekday vs Weekend
  const weekdayTotal = weekdayCounts.slice(0, 5).reduce((a, b) => a + b, 0);
  const weekendTotal = weekdayCounts[5] + weekdayCounts[6];
  const datedTotal = weekdayTotal + weekendTotal;
  if (weekdayTotal > 0 && weekendTotal > 0 && datedTotal > 0) {
    const weekdayPct = Math.round((weekdayTotal / datedTotal) * 100);
    const weekendPct = 100 - weekdayPct;
    let busiestDayIdx = 0;
    for (let i = 1; i < 7; i++) {
      if (weekdayCounts[i] > weekdayCounts[busiestDayIdx]) busiestDayIdx = i;
    }

    slides.push({
      id: `week-${now + 6}`,
      type: 'comparison',
      durationMs: 6000,
      kicker: copy.weekdayWeekendKicker,
      title: copy.weekdayWeekendTitle,
      beforeLabel: copy.weekdayLabel,
      beforeValue: `%${weekdayPct}`,
      afterLabel: copy.weekendLabel,
      afterValue: `%${weekendPct}`,
      deltaLabel: `${weekdayNames[busiestDayIdx] ?? ''}`.slice(0, 40),
      beforePercent: weekdayPct,
      afterPercent: weekendPct,
      footnote: formatWhatsAppTemplate(copy.weekdayWeekendFootnote, {
        busiestDay: weekdayNames[busiestDayIdx] ?? '',
        count: weekdayCounts[busiestDayIdx].toLocaleString(numLocale),
      }).slice(0, 240),
    });
  }

  // 8. Monthly Trend (>= 3 months) or 24h Sparkline
  const sortedMonths = [...monthCounts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  if (sortedMonths.length >= 3) {
    const slicedMonths = sortedMonths.slice(-90);
    const monthPoints = slicedMonths.map(([, c]) => c);
    let peakMonthIdx = 0;
    for (let i = 1; i < slicedMonths.length; i++) {
      if (slicedMonths[i][1] > slicedMonths[peakMonthIdx][1]) peakMonthIdx = i;
    }
    const [peakYM, peakMCount] = slicedMonths[peakMonthIdx];
    const [pY, pM] = peakYM.split('-').map(Number);
    const [sY, sM] = slicedMonths[0][0].split('-').map(Number);
    const [eY, eM] = slicedMonths[slicedMonths.length - 1][0].split('-').map(Number);

    const mid = Math.floor(monthPoints.length / 2);
    const firstHalf = monthPoints.slice(0, mid).reduce((a, b) => a + b, 0);
    const secondHalf = monthPoints.slice(mid).reduce((a, b) => a + b, 0);
    const deltaPct = firstHalf > 0 ? Math.round(((secondHalf - firstHalf) / firstHalf) * 100) : 0;

    slides.push({
      id: `spark-${now + 7}`,
      type: 'sparkline',
      durationMs: 6000,
      kicker: copy.monthlyKicker,
      title: copy.monthlyTitle,
      headlineValue: peakMCount.toLocaleString(numLocale),
      unit: copy.monthlyUnit,
      points: monthPoints,
      startLabel: formatMonthLabel(sY, sM - 1, locale).slice(0, 24),
      endLabel: formatMonthLabel(eY, eM - 1, locale).slice(0, 24),
      peakLabel: formatWhatsAppTemplate(copy.monthlyPeakLabel, {
        month: formatMonthLabel(pY, pM - 1, locale),
        count: peakMCount.toLocaleString(numLocale),
      }).slice(0, 64),
      deltaBadge: `${deltaPct >= 0 ? '+' : ''}${deltaPct}%`.slice(0, 24),
      fillArea: true,
      smooth: true,
    });
  } else {
    slides.push({
      id: `spark-${now + 7}`,
      type: 'sparkline',
      durationMs: 6000,
      kicker: copy.hourlyKicker,
      title: copy.hourlyTitle,
      headlineValue: hourCounts[peakHour].toLocaleString(numLocale),
      unit: copy.hourlyUnit,
      points: hourCounts,
      startLabel: '00:00',
      endLabel: '23:00',
      peakLabel: formatWhatsAppTemplate(copy.hourlyPeakLabel, {
        hour: String(peakHour).padStart(2, '0'),
      }).slice(0, 64),
      fillArea: true,
      smooth: true,
    });
  }

  // 9. Top Emojis
  if (topEmojis.length > 0) {
    slides.push({
      id: `emojis-${now + 8}`,
      type: 'top-list',
      durationMs: 6000,
      kicker: copy.emojiKicker,
      title: copy.emojiTitle,
      items: topEmojis.map(([emoji, count], idx) => {
        const topUser = topEntryForMap(emojiBySender.get(emoji));
        return {
          rank: idx + 1,
          title: emoji.slice(0, 80),
          metric: `${count}x`,
          subtext: topUser
            ? formatWhatsAppTemplate(copy.emojiSubtext, {
                sender: topUser[0].slice(0, 32),
                count: topUser[1],
              }).slice(0, 120)
            : undefined,
        };
      }),
    });
  }

  // 10. Top Words
  if (topWords.length > 0) {
    slides.push({
      id: `words-${now + 9}`,
      type: 'top-list',
      durationMs: 6500,
      kicker: copy.wordsKicker,
      title: copy.wordsTitle,
      items: topWords.map(([word, count], idx) => {
        const topUser = topEntryForMap(wordBySender.get(word));
        return {
          rank: idx + 1,
          title: word.slice(0, 80),
          metric: `${count}x`,
          subtext: topUser
            ? formatWhatsAppTemplate(copy.wordsSubtext, {
                sender: topUser[0].slice(0, 32),
                count: topUser[1],
              }).slice(0, 120)
            : undefined,
        };
      }),
    });
  }

  // 11. Chat Archetype (Persona)
  const avgWordsPerMsg = totalMessages > 0 ? Math.round(totalWords / totalMessages) : 0;
  const weekendShare = datedTotal > 0 ? weekendTotal / datedTotal : 0;
  const archetypeKey =
    nightPct >= 58
      ? 'nightOwls'
      : avgWordsPerMsg >= 14
        ? 'novelists'
        : medianReplySec !== null && medianReplySec <= 180
          ? 'rapidFire'
          : weekendShare >= 0.42
            ? 'weekendCrew'
            : longestStreak >= 14
              ? 'dailyRitual'
              : sortedSenders.length >= 4
                ? 'livelyGroup'
                : 'balanced';

  const archetypeCopy = copy.archetypes[archetypeKey];
  const traits: string[] = [
    formatWhatsAppTemplate(copy.traitMessagesPerDay, {
      perDay: msgsPerActiveDay.toLocaleString(numLocale),
    }).slice(0, 40),
    formatWhatsAppTemplate(copy.traitPeakHour, {
      hour: String(peakHour).padStart(2, '0'),
    }).slice(0, 40),
    formatWhatsAppTemplate(copy.traitWordsPerMsg, { avgWords: avgWordsPerMsg }).slice(0, 40),
  ];
  if (medianReplySec !== null) {
    traits.push(
      formatWhatsAppTemplate(copy.traitMedianReply, {
        reply: formatDuration(medianReplySec, locale),
      }).slice(0, 40)
    );
  } else if (longestStreak >= 2) {
    traits.push(formatWhatsAppTemplate(copy.traitStreak, { streak: longestStreak }).slice(0, 40));
  }
  if (mediaCount > 0 && traits.length < 5) {
    traits.push(
      formatWhatsAppTemplate(copy.traitMedia, {
        count: mediaCount.toLocaleString(numLocale),
      }).slice(0, 40)
    );
  }

  const waCode =
    `${nightPct >= 50 ? 'N' : 'D'}` +
    `${avgWordsPerMsg >= 10 ? 'L' : 'R'}` +
    `${weekendShare >= 0.35 ? 'W' : 'K'}` +
    `${longestStreak >= 7 ? 'S' : 'F'}`;

  slides.push({
    id: `persona-${now + 10}`,
    type: 'persona',
    durationMs: 6500,
    kicker: copy.personaKicker,
    archetype: archetypeCopy.archetype,
    code: waCode,
    title: archetypeCopy.title,
    description: archetypeCopy.description,
    traits,
    traitScores: [
      { label: locale === 'tr' ? 'Gece Enerjisi' : 'Night Energy', score: Math.min(100, Math.max(0, nightPct)) },
      { label: locale === 'tr' ? 'Hafta Sonu' : 'Weekend Split', score: Math.min(100, Math.max(0, Math.round(weekendShare * 100))) },
      { label: locale === 'tr' ? 'Süreklilik' : 'Consistency', score: Math.min(100, Math.max(10, Math.round((longestStreak / Math.max(activeDays, 1)) * 100))) },
    ],
  });

  // 12. 6-Stat Summary Card
  const summaryStats = [
    { label: copy.summaryMessages, value: totalMessages.toLocaleString(numLocale) },
    activeDays >= 2
      ? {
          label: copy.summaryStreak,
          value: `${longestStreak} ${copy.unitDays}`.slice(0, 40),
        }
      : {
          label: copy.summaryActiveDays,
          value: `${Math.max(activeDays, 1)} ${copy.unitDays}`.slice(0, 40),
        },
    { label: copy.summaryPeakHour, value: `${String(peakHour).padStart(2, '0')}:00` },
    { label: copy.summaryTopSender, value: (sortedSenders[0]?.[0] ?? '-').slice(0, 16) },
    topEmojis.length > 0
      ? { label: copy.summaryTopEmoji, value: `${topEmojis[0][0]} (${topEmojis[0][1]}x)`.slice(0, 40) }
      : { label: copy.summaryTopWord, value: (topWords[0]?.[0] ?? '-').slice(0, 24) },
    medianReplySec !== null
      ? { label: copy.summaryMedianReply, value: formatDuration(medianReplySec, locale).slice(0, 40) }
      : { label: copy.summaryWords, value: totalWords.toLocaleString(numLocale).slice(0, 40) },
  ];

  slides.push({
    id: `summary-${now + 11}`,
    type: 'summary',
    durationMs: 7500,
    kicker: copy.summaryKicker,
    title: baseTitle,
    handle: (sortedSenders[0]?.[0] ?? copy.summaryFallbackHandle).slice(0, 40),
    stats: summaryStats,
    footerNote: copy.summaryFooter,
  });

  return WrapProjectSchema.parse({
    id: `wa-${now}`,
    title: baseTitle.slice(0, 80),
    themeId,
    slides,
  });
}
