import { WrapProjectSchema, type Slide, type ThemeId, type WrapProject } from '../schema/wrap.schema';
import type { AiChatMessages, Locale } from '../i18n/types';
import { loadLocaleMessages } from '../i18n/translations';
import {
  formatAiMonthLabel,
  formatAiShortDate,
  formatAiTemplate,
  getAiChatExtraCopy,
  getAiWeekdayNames,
} from '../i18n/aiChatExtra';

export type AiChatPlatform = 'ChatGPT' | 'Claude' | 'Gemini';

const MAX_AI_CHAT_BYTES = 25 * 1024 * 1024;
const DAY_HOURS = 24;
const TOPICS = new Map<string, string>([
  ['api', 'API'], ['apis', 'API'], ['backend', 'Backend'], ['frontend', 'Frontend'],
  ['code', 'Coding'], ['coding', 'Coding'], ['programming', 'Coding'], ['kod', 'Coding'],
  ['debug', 'Debugging'], ['debugging', 'Debugging'], ['hata', 'Debugging'],
  ['python', 'Python'], ['javascript', 'JavaScript'], ['typescript', 'TypeScript'],
  ['react', 'React'], ['nodejs', 'Node.js'], ['node', 'Node.js'], ['sql', 'SQL'],
  ['html', 'HTML'], ['css', 'CSS'], ['linux', 'Linux'], ['git', 'Git'],
  ['cloud', 'Cloud'], ['security', 'Security'], ['guvenlik', 'Security'],
  ['data', 'Data'], ['veri', 'Data'], ['database', 'Databases'],
  ['machinelearning', 'Machine learning'], ['ml', 'Machine learning'], ['ai', 'AI'],
  ['design', 'Design'], ['tasarim', 'Design'], ['writing', 'Writing'], ['yazma', 'Writing'],
  ['translation', 'Translation'], ['ceviri', 'Translation'], ['research', 'Research'],
  ['arastirma', 'Research'], ['education', 'Learning'], ['learning', 'Learning'],
  ['finance', 'Finance'], ['travel', 'Travel'], ['seyahat', 'Travel'],
  ['health', 'Health'], ['saglik', 'Health'], ['cooking', 'Cooking'], ['recipe', 'Cooking'],
  ['math', 'Mathematics'], ['mathematics', 'Mathematics'], ['science', 'Science'],
]);

const PLEASE_RE = /\b(please|lütfen|rica ederim)\b/i;
const THANKS_RE = /\b(thank you|thanks|thx|teşekkür|teşekkürler|sağ ol|eyvallah)\b/i;
const SORRY_RE = /\b(sorry|apologize|my bad|pardon|özür|kusura bakma)\b/i;
const PUSHBACK_RE = /\b(no,|actually|wait,|wrong|instead|not what i|hayır|yanlış|aslında|bunun yerine)\b/i;
const ASSISTANT_AGREE_RE = /\b(you(?:'re| are) (?:absolutely )?right|good catch|kesinlikle haklısın|çok haklısın)\b/i;

interface ChatMessage {
  role: 'user' | 'assistant';
  timestamp: number | null;
  text: string;
  model?: string;
}

interface ChatConversation {
  messages: ChatMessage[];
}

interface ReceiptsCounts {
  please: number;
  thanks: number;
  sorry: number;
  questions: number;
  pushback: number;
  allCaps: number;
  assistantAgree: number;
}

interface ChatMetrics {
  conversations: number;
  userMessages: number;
  assistantMessages: number;
  userWords: number;
  assistantWords: number;
  peakHour: number;
  daytimePercent: number;
  nighttimePercent: number;
  longestThread: number;
  topics: Array<{ label: string; count: number }>;
  hourCounts: number[];
  weeklyHourGrid: number[];
  activeDays: number;
  longestStreak: number;
  peakDayKey: string;
  peakDayCount: number;
  firstDate: Date | null;
  lastDate: Date | null;
  sortedMonths: Array<[string, number]>;
  models: Array<{ label: string; count: number }>;
  estimatedApiCostUsd: number;
  receipts: ReceiptsCounts;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function getText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    return value.filter((part): part is string => typeof part === 'string').join(' ');
  }
  if (isRecord(value)) {
    if (typeof value.text === 'string') return value.text;
    if (Array.isArray(value.parts)) return getText(value.parts);
  }
  return '';
}

function getTimestamp(value: unknown, unixSeconds = false): number | null {
  const timestamp =
    typeof value === 'number'
      ? value * (unixSeconds ? 1000 : 1)
      : typeof value === 'string'
        ? Date.parse(value)
        : Number.NaN;
  return Number.isFinite(timestamp) && Number.isFinite(new Date(timestamp).getTime())
    ? timestamp
    : null;
}

function normalizeModelName(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('gpt-4o-mini')) return 'GPT-4o mini';
  if (lower.includes('gpt-4o')) return 'GPT-4o';
  if (lower.includes('gpt-4.5')) return 'GPT-4.5';
  if (lower.includes('gpt-4')) return 'GPT-4';
  if (lower.includes('o3-mini')) return 'o3-mini';
  if (lower.includes('o3')) return 'o3';
  if (lower.includes('o1')) return 'o1';
  if (lower.includes('opus')) return 'Claude Opus';
  if (lower.includes('sonnet')) return 'Claude Sonnet';
  if (lower.includes('haiku')) return 'Claude Haiku';
  if (lower.includes('gemini-2.5-pro')) return 'Gemini 2.5 Pro';
  if (lower.includes('gemini-2.5-flash')) return 'Gemini 2.5 Flash';
  if (lower.includes('gemini')) return 'Gemini';
  return raw.slice(0, 32);
}

function estimateCostPerMillion(model: string): { input: number; output: number } {
  const lower = model.toLowerCase();
  if (lower.includes('opus')) return { input: 15, output: 75 };
  if (lower.includes('sonnet') || lower.includes('gpt-4o') || lower.includes('pro')) {
    return { input: 3, output: 15 };
  }
  if (lower.includes('haiku') || lower.includes('mini') || lower.includes('flash')) {
    return { input: 0.4, output: 1.6 };
  }
  return { input: 2.5, output: 10 };
}

function parseChatGpt(value: unknown): ChatConversation[] | null {
  if (!Array.isArray(value) || !value.some((item) => isRecord(item) && isRecord(item.mapping))) {
    return null;
  }
  return value.flatMap((item): ChatConversation[] => {
    if (!isRecord(item) || !isRecord(item.mapping)) return [];
    const defaultModel = getString(item.default_model_slug) ?? undefined;
    const messages = Object.values(item.mapping).flatMap((node): ChatMessage[] => {
      if (!isRecord(node) || !isRecord(node.message)) return [];
      const message = node.message;
      const author = isRecord(message.author) ? message.author : null;
      const role = author?.role;
      if (role !== 'user' && role !== 'assistant') return [];
      const text = getText(message.content);
      const timestamp = getTimestamp(message.create_time, true);
      const meta = isRecord(message.metadata) ? message.metadata : null;
      const model =
        getString(meta?.model_slug) ?? getString(meta?.default_model_slug) ?? defaultModel;
      return [{ role, timestamp, text, model: model ?? undefined }];
    });
    return [{ messages }];
  });
}

function parseClaude(value: unknown): ChatConversation[] | null {
  if (!Array.isArray(value) || !value.some((item) => isRecord(item) && Array.isArray(item.chat_messages))) {
    return null;
  }
  return value.flatMap((item): ChatConversation[] => {
    if (!isRecord(item) || !Array.isArray(item.chat_messages)) return [];
    const convModel = getString(item.model) ?? undefined;
    const messages = item.chat_messages.flatMap((entry): ChatMessage[] => {
      if (!isRecord(entry)) return [];
      const sender = entry.sender;
      if (sender !== 'human' && sender !== 'assistant') return [];
      const rawText = typeof entry.text === 'string' ? entry.text : entry.content;
      const model = getString(entry.model) ?? convModel;
      return [{
        role: sender === 'human' ? 'user' : 'assistant',
        timestamp: getTimestamp(entry.created_at),
        text: getText(rawText),
        model: model ?? undefined,
      }];
    });
    return [{ messages }];
  });
}

function parseGemini(value: unknown): ChatConversation[] | null {
  if (
    !Array.isArray(value) ||
    !value.some((item) => isRecord(item) && (
      (typeof item.header === 'string' || typeof item.title === 'string') &&
      typeof item.time === 'string' &&
      (typeof item.safeHtmlItem === 'string' || Array.isArray(item.subtitles))
    ))
  ) {
    return null;
  }
  const byDay = new Map<string, ChatMessage[]>();
  for (const item of value) {
    if (!isRecord(item)) continue;
    const timestamp = getTimestamp(item.time);
    const key = timestamp === null ? 'unknown-date' : new Date(timestamp).toISOString().slice(0, 10);
    const text = [
      getString(item.title),
      getString(item.safeHtmlItem),
      Array.isArray(item.subtitles)
        ? item.subtitles.map((subtitle) => isRecord(subtitle) ? getString(subtitle.name) : null).filter(Boolean).join(' ')
        : null,
    ].filter((part): part is string => Boolean(part)).join(' ');
    const messages = byDay.get(key) ?? [];
    messages.push({ role: 'user', timestamp, text });
    byDay.set(key, messages);
  }
  return [...byDay.values()].map((messages) => ({ messages }));
}

export function detectAiChatPlatform(value: unknown): AiChatPlatform | null {
  if (parseChatGpt(value)) return 'ChatGPT';
  if (parseClaude(value)) return 'Claude';
  if (parseGemini(value)) return 'Gemini';
  return null;
}

function normalizeTopicToken(token: string): string {
  return token.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9+#]/g, '');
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

function collectMetrics(conversations: ChatConversation[]): ChatMetrics {
  let userMessages = 0;
  let assistantMessages = 0;
  let userWords = 0;
  let assistantWords = 0;
  let longestThread = 0;
  let daytimeCount = 0;
  let timestampCount = 0;
  let estimatedApiCostUsd = 0;
  const hourCounts = new Array<number>(DAY_HOURS).fill(0);
  const weeklyHourGrid = new Array<number>(7 * DAY_HOURS).fill(0);
  const topicCounts = new Map<string, number>();
  const dayCounts = new Map<string, number>();
  const monthCounts = new Map<string, number>();
  const modelCounts = new Map<string, number>();
  const receipts: ReceiptsCounts = {
    please: 0,
    thanks: 0,
    sorry: 0,
    questions: 0,
    pushback: 0,
    allCaps: 0,
    assistantAgree: 0,
  };

  let firstDate: Date | null = null;
  let lastDate: Date | null = null;

  for (const conversation of conversations) {
    const messages = conversation.messages;
    longestThread = Math.max(longestThread, messages.length);
    for (const message of messages) {
      if (message.role === 'user') userMessages++;
      else assistantMessages++;

      const words = message.text.match(/[\p{L}\p{N}+#.-]{3,}/gu) ?? [];
      if (message.role === 'user') {
        userWords += words.length;
        if (PLEASE_RE.test(message.text)) receipts.please++;
        if (THANKS_RE.test(message.text)) receipts.thanks++;
        if (SORRY_RE.test(message.text)) receipts.sorry++;
        if (message.text.includes('?')) receipts.questions++;
        if (PUSHBACK_RE.test(message.text)) receipts.pushback++;
        const letters = message.text.replace(/[^\p{L}]/gu, '');
        if (letters.length >= 12 && letters === letters.toUpperCase()) {
          receipts.allCaps++;
        }
      } else {
        assistantWords += words.length;
        if (ASSISTANT_AGREE_RE.test(message.text)) receipts.assistantAgree++;
      }

      if (message.model) {
        const label = normalizeModelName(message.model);
        modelCounts.set(label, (modelCounts.get(label) ?? 0) + 1);
        const rates = estimateCostPerMillion(label);
        const tokens = words.length * 1.33;
        estimatedApiCostUsd +=
          (tokens / 1_000_000) * (message.role === 'user' ? rates.input : rates.output);
      } else {
        const tokens = words.length * 1.33;
        estimatedApiCostUsd += (tokens / 1_000_000) * (message.role === 'user' ? 2.5 : 10);
      }

      for (const word of words) {
        const label = TOPICS.get(normalizeTopicToken(word));
        if (label) topicCounts.set(label, (topicCounts.get(label) ?? 0) + 1);
      }

      if (message.timestamp !== null) {
        const date = new Date(message.timestamp);
        if (!firstDate || date < firstDate) firstDate = date;
        if (!lastDate || date > lastDate) lastDate = date;

        const hour = date.getHours();
        hourCounts[hour]++;
        timestampCount++;
        if (hour >= 6 && hour < 18) daytimeCount++;

        const monIdx = (date.getDay() + 6) % 7;
        weeklyHourGrid[monIdx * DAY_HOURS + hour]++;

        const dayKey = toDayKey(date);
        dayCounts.set(dayKey, (dayCounts.get(dayKey) ?? 0) + 1);
        const monthKey = toMonthKey(date);
        monthCounts.set(monthKey, (monthCounts.get(monthKey) ?? 0) + 1);
      }
    }
  }

  let peakHour = 0;
  for (let hour = 1; hour < DAY_HOURS; hour++) {
    if (hourCounts[hour] > hourCounts[peakHour]) peakHour = hour;
  }
  const daytimePercent = timestampCount > 0 ? Math.round((daytimeCount / timestampCount) * 100) : 50;

  const sortedDayKeys = [...dayCounts.keys()].sort();
  let peakDayKey = sortedDayKeys[0] ?? '';
  let peakDayCount = 0;
  for (const [k, v] of dayCounts.entries()) {
    if (v > peakDayCount) {
      peakDayCount = v;
      peakDayKey = k;
    }
  }

  return {
    conversations: conversations.length,
    userMessages,
    assistantMessages,
    userWords,
    assistantWords,
    peakHour,
    daytimePercent,
    nighttimePercent: 100 - daytimePercent,
    longestThread,
    topics: [...topicCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 5)
      .map(([label, count]) => ({ label, count })),
    hourCounts,
    weeklyHourGrid,
    activeDays: sortedDayKeys.length,
    longestStreak: computeLongestStreak(sortedDayKeys),
    peakDayKey,
    peakDayCount,
    firstDate,
    lastDate,
    sortedMonths: [...monthCounts.entries()].sort((a, b) => a[0].localeCompare(b[0])),
    models: [...modelCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 5)
      .map(([label, count]) => ({ label, count })),
    estimatedApiCostUsd,
    receipts,
  };
}

function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => String(values[key] ?? ''));
}

function buildProjectFromParsed(
  parsed: unknown,
  themeId: ThemeId,
  t: AiChatMessages,
  locale: Locale
): WrapProject | null {
  const chatGpt = parseChatGpt(parsed);
  const claude = chatGpt ? null : parseClaude(parsed);
  const gemini = chatGpt || claude ? null : parseGemini(parsed);
  const platform: AiChatPlatform | null = chatGpt
    ? 'ChatGPT'
    : claude
      ? 'Claude'
      : gemini
        ? 'Gemini'
        : null;
  const conversations = chatGpt ?? claude ?? gemini;
  if (!platform || !conversations) return null;

  const metrics = collectMetrics(conversations.filter((conversation) => conversation.messages.length > 0));
  if (metrics.userMessages + metrics.assistantMessages === 0) throw new Error(t.noMessages);

  const extra = getAiChatExtraCopy(locale);
  const numLocale = locale === 'tr' ? 'tr-TR' : 'en-US';
  const totalMessages = metrics.userMessages + metrics.assistantMessages;
  const persona = metrics.nighttimePercent >= 60
    ? t.midnightArchitect
    : metrics.topics.some((topic) => ['Coding', 'Debugging', 'Python', 'JavaScript', 'TypeScript'].includes(topic.label))
      ? t.relentlessDebugger
      : t.promptPolymath;
  const topicItems = metrics.topics.length > 0
    ? metrics.topics
    : [{ label: t.noTopic, count: 1 }];
  const now = Date.now();

  const heroSubtitle =
    metrics.firstDate && metrics.lastDate && metrics.activeDays >= 2
      ? formatAiTemplate(extra.heroWithDates, {
          start: formatAiShortDate(metrics.firstDate, locale),
          end: formatAiShortDate(metrics.lastDate, locale),
          conversations: metrics.conversations.toLocaleString(numLocale),
          messages: totalMessages.toLocaleString(numLocale),
        })
      : format(t.heroSubtitle, {
          conversations: metrics.conversations,
          messages: totalMessages,
        });

  const costLabel =
    metrics.estimatedApiCostUsd >= 0.1
      ? `$${metrics.estimatedApiCostUsd.toFixed(metrics.estimatedApiCostUsd >= 10 ? 0 : 2)}`
      : null;

  const slides: Slide[] = [
    {
      id: `ai-chat-hero-${now}`,
      type: 'hero',
      durationMs: 5000,
      kicker: t.heroKicker,
      badge: `${platform} ${new Date().getFullYear()}`,
      title: format(t.projectTitle, { platform }),
      subtitle: heroSubtitle,
    },
    ...(metrics.userMessages >= 5
      ? [
          {
            id: `ai-chat-quiz-${now + 20}`,
            type: 'quiz' as const,
            durationMs: 6500,
            kicker: locale === 'tr' ? 'TAHMİN ET' : 'QUICK GUESS',
            question:
              locale === 'tr'
                ? `${platform}'a toplam kaç prompt yazdın?`
                : `How many prompts did you send to ${platform}?`,
            options: [
              Math.max(1, Math.round(metrics.userMessages * 0.6)).toLocaleString(numLocale),
              metrics.userMessages.toLocaleString(numLocale),
              Math.round(metrics.userMessages * 1.5).toLocaleString(numLocale),
            ],
            correctIndex: 1,
            revealValue: `${metrics.userMessages.toLocaleString(numLocale)} ${t.promptUnit}`,
            revealNote: t.promptLabel,
          },
        ]
      : []),
    {
      id: `ai-chat-stat-${now + 1}`,
      type: 'big-stat',
      durationMs: 5500,
      kicker: t.promptKicker,
      value: metrics.userMessages,
      unit: t.promptUnit,
      label: t.promptLabel,
      comparison:
        format(t.wordRatio, {
          userWords: metrics.userWords,
          assistantWords: metrics.assistantWords,
        }) + (costLabel ? formatAiTemplate(extra.costSuffix, { cost: costLabel }) : ''),
    },
  ];

  if (metrics.activeDays >= 2) {
    const peakDateFormatted = metrics.peakDayKey
      ? formatAiShortDate(new Date(`${metrics.peakDayKey}T12:00:00`), locale)
      : '-';
    slides.push({
      id: `ai-chat-streak-${now + 2}`,
      type: 'big-stat',
      durationMs: 5500,
      kicker: extra.streakKicker,
      value: metrics.longestStreak,
      unit: extra.streakUnit,
      label: extra.streakLabel,
      comparison: formatAiTemplate(extra.streakComparison, {
        peakDate: peakDateFormatted,
        peakCount: metrics.peakDayCount.toLocaleString(numLocale),
      }),
    });
  }

  if (metrics.activeDays >= 1) {
    const weekdayNames = getAiWeekdayNames(locale);
    let peakGridIdx = 0;
    for (let i = 1; i < metrics.weeklyHourGrid.length; i++) {
      if (metrics.weeklyHourGrid[i] > metrics.weeklyHourGrid[peakGridIdx]) peakGridIdx = i;
    }
    const peakDayIdx = Math.floor(peakGridIdx / DAY_HOURS);
    const peakGridHour = peakGridIdx % DAY_HOURS;

    slides.push({
      id: `ai-chat-heatmap-${now + 3}`,
      type: 'heatmap',
      durationMs: 6500,
      kicker: extra.heatmapKicker,
      title: extra.heatmapTitle,
      subtitle: extra.heatmapSubtitle,
      variant: 'weekly-hours',
      columns: 24,
      rows: 7,
      levels: quantizeHeatmap(metrics.weeklyHourGrid),
      peakCell: {
        index: peakGridIdx,
        label: formatAiTemplate(extra.heatmapPeakLabel, {
          day: weekdayNames[peakDayIdx] ?? '',
          hour: String(peakGridHour).padStart(2, '0'),
          count: metrics.weeklyHourGrid[peakGridIdx].toLocaleString(numLocale),
        }).slice(0, 80),
      },
      legendLow: extra.heatmapLow,
      legendHigh: extra.heatmapHigh,
      footnote: formatAiTemplate(extra.heatmapFootnote, {
        activeDays: metrics.activeDays.toLocaleString(numLocale),
      }).slice(0, 140),
    });
  }

  slides.push({
    id: `ai-chat-comparison-${now + 4}`,
    type: 'comparison',
    durationMs: 6000,
    kicker: t.activityKicker,
    title: t.activityTitle,
    beforeLabel: t.daytime,
    beforeValue: `${metrics.daytimePercent}%`,
    afterLabel: t.nighttime,
    afterValue: `${metrics.nighttimePercent}%`,
    deltaLabel: format(t.peakHour, { hour: String(metrics.peakHour).padStart(2, '0') }),
    beforePercent: metrics.daytimePercent,
    afterPercent: metrics.nighttimePercent,
  });

  if (metrics.sortedMonths.length >= 3) {
    const slicedMonths = metrics.sortedMonths.slice(-90);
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
      id: `ai-chat-spark-${now + 5}`,
      type: 'sparkline',
      durationMs: 6000,
      kicker: extra.monthlyKicker,
      title: extra.monthlyTitle,
      headlineValue: peakMCount.toLocaleString(numLocale),
      unit: extra.monthlyUnit,
      points: monthPoints,
      startLabel: formatAiMonthLabel(sY, pM ? sM - 1 : 0, locale).slice(0, 24),
      endLabel: formatAiMonthLabel(eY, eM - 1, locale).slice(0, 24),
      peakLabel: formatAiTemplate(extra.monthlyPeakLabel, {
        month: formatAiMonthLabel(pY, pM - 1, locale),
        count: peakMCount.toLocaleString(numLocale),
      }).slice(0, 64),
      deltaBadge: `${deltaPct >= 0 ? '+' : ''}${deltaPct}%`.slice(0, 24),
      fillArea: true,
      smooth: true,
    });
  } else if (metrics.activeDays >= 1) {
    slides.push({
      id: `ai-chat-spark-${now + 5}`,
      type: 'sparkline',
      durationMs: 6000,
      kicker: extra.hourlyKicker,
      title: extra.hourlyTitle,
      headlineValue: metrics.hourCounts[metrics.peakHour].toLocaleString(numLocale),
      unit: extra.hourlyUnit,
      points: metrics.hourCounts,
      startLabel: '00:00',
      endLabel: '23:00',
      peakLabel: formatAiTemplate(extra.hourlyPeakLabel, {
        hour: String(metrics.peakHour).padStart(2, '0'),
      }).slice(0, 64),
      fillArea: true,
      smooth: true,
    });
  }

  if (metrics.models.length > 0) {
    const modelTotal = metrics.models.reduce((sum, m) => sum + m.count, 0) || 1;
    slides.push({
      id: `ai-chat-models-${now + 6}`,
      type: 'top-list',
      durationMs: 6000,
      kicker: extra.modelsKicker,
      title: extra.modelsTitle,
      items: metrics.models.map((m, idx) => ({
        rank: idx + 1,
        title: m.label,
        metric: `${m.count}x`,
        subtext: formatAiTemplate(extra.modelShareSubtext, {
          pct: Math.round((m.count / modelTotal) * 100),
        }),
      })),
    });
  }

  const receiptEntries = (
    Object.entries(metrics.receipts) as Array<[keyof ReceiptsCounts, number]>
  )
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  if (receiptEntries.length > 0) {
    slides.push({
      id: `ai-chat-receipts-${now + 7}`,
      type: 'top-list',
      durationMs: 6500,
      kicker: extra.receiptsKicker,
      title: extra.receiptsTitle,
      items: receiptEntries.map(([key, count], idx) => ({
        rank: idx + 1,
        title: extra.receiptLabels[key],
        metric: `${count}x`,
        subtext: extra.receiptSubtext[key],
      })),
    });
  }

  slides.push(
    {
      id: `ai-chat-list-${now + 8}`,
      type: 'top-list',
      durationMs: 6500,
      kicker: t.topicKicker,
      title: t.topicTitle,
      items: topicItems.map((topic, index) => ({
        rank: index + 1,
        title: topic.label,
        metric: format(t.topicMentions, { count: topic.count }),
      })),
    },
    {
      id: `ai-chat-persona-${now + 9}`,
      type: 'persona',
      durationMs: 6500,
      kicker: t.personaKicker,
      archetype: persona,
      code:
        `${metrics.nighttimePercent >= 50 ? 'N' : 'D'}` +
        `${metrics.topics.some((tp) => ['Coding', 'Debugging', 'Python', 'JavaScript', 'TypeScript'].includes(tp.label)) ? 'B' : 'E'}` +
        `${metrics.receipts.please + metrics.receipts.thanks >= 2 ? 'P' : 'C'}` +
        `${metrics.longestStreak >= 5 ? 'S' : 'M'}`,
      title: persona,
      description: format(t.personaDescription, { longestThread: metrics.longestThread }),
      traits: [t.traitCurious, t.traitConsistent, t.traitAnalytical],
      traitScores: [
        { label: locale === 'tr' ? 'Gece Odağı' : 'Night Focus', score: metrics.nighttimePercent },
        {
          label: locale === 'tr' ? 'Soru Yoğunluğu' : 'Curiosity',
          score: Math.min(100, Math.round((metrics.receipts.questions / Math.max(metrics.userMessages, 1)) * 100)),
        },
        {
          label: locale === 'tr' ? 'Nezaket' : 'Politeness',
          score: Math.min(100, Math.round(((metrics.receipts.please + metrics.receipts.thanks) / Math.max(metrics.userMessages, 1)) * 100)),
        },
      ],
    },
    {
      id: `ai-chat-summary-${now + 10}`,
      type: 'summary',
      durationMs: 7500,
      kicker: t.summaryKicker,
      title: t.summaryTitle,
      handle: platform,
      stats: [
        { label: t.conversationsLabel, value: String(metrics.conversations) },
        { label: t.promptsLabel, value: String(metrics.userMessages) },
        { label: t.peakHourLabel, value: `${String(metrics.peakHour).padStart(2, '0')}:00` },
        metrics.activeDays >= 2
          ? { label: extra.summaryStreakLabel, value: `${metrics.longestStreak} ${extra.unitDays}` }
          : { label: t.topTopicLabel, value: metrics.topics[0]?.label ?? t.noTopic },
        metrics.models[0]
          ? { label: extra.summaryTopModelLabel, value: metrics.models[0].label.slice(0, 24) }
          : { label: t.longestThreadLabel, value: String(metrics.longestThread) },
        costLabel
          ? { label: extra.summaryCostLabel, value: costLabel }
          : { label: t.longestThreadLabel, value: String(metrics.longestThread) },
      ],
      footerNote: t.privacyFooter,
    }
  );

  return WrapProjectSchema.parse({
    id: `ai-chat-${platform.toLowerCase()}-${now}`,
    title: format(t.projectTitle, { platform }),
    themeId,
    slides,
  });
}

export async function tryParseAiChatExport(
  text: string,
  themeId: ThemeId,
  locale: Locale = 'tr'
): Promise<WrapProject | null> {
  const messages = await loadLocaleMessages(locale);
  const t = messages.aiChat;
  if (new TextEncoder().encode(text).byteLength > MAX_AI_CHAT_BYTES) {
    throw new Error(t.fileTooLarge);
  }
  try {
    return buildProjectFromParsed(JSON.parse(text) as unknown, themeId, t, locale);
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

export async function parseAiChatExport(
  text: string,
  themeId: ThemeId,
  locale: Locale = 'tr'
): Promise<WrapProject> {
  const messages = await loadLocaleMessages(locale);
  const t = messages.aiChat;
  if (new TextEncoder().encode(text).byteLength > MAX_AI_CHAT_BYTES) {
    throw new Error(t.fileTooLarge);
  }
  if (!text.trim()) throw new Error(t.malformedExport);

  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    throw new Error(t.malformedExport);
  }
  const project = buildProjectFromParsed(parsed, themeId, t, locale);
  if (!project) throw new Error(t.unsupportedExport);
  return project;
}
