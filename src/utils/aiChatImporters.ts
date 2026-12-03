import { WrapProjectSchema, type Slide, type ThemeId, type WrapProject } from '../schema/wrap.schema';
import type { AiChatMessages, Locale } from '../i18n/types';
import { loadLocaleMessages } from '../i18n/translations';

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
  ['data', 'Data'], ['veri', 'Data'], ['database', 'Databases'], ['database', 'Databases'],
  ['machinelearning', 'Machine learning'], ['ml', 'Machine learning'], ['ai', 'AI'],
  ['design', 'Design'], ['tasarim', 'Design'], ['writing', 'Writing'], ['yazma', 'Writing'],
  ['translation', 'Translation'], ['ceviri', 'Translation'], ['research', 'Research'],
  ['arastirma', 'Research'], ['education', 'Learning'], ['learning', 'Learning'],
  ['finance', 'Finance'], ['finance', 'Finance'], ['travel', 'Travel'], ['seyahat', 'Travel'],
  ['health', 'Health'], ['saglik', 'Health'], ['cooking', 'Cooking'], ['recipe', 'Cooking'],
  ['math', 'Mathematics'], ['mathematics', 'Mathematics'], ['science', 'Science'],
]);

interface ChatMessage {
  role: 'user' | 'assistant';
  timestamp: number | null;
  text: string;
}

interface ChatConversation {
  messages: ChatMessage[];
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

function parseChatGpt(value: unknown): ChatConversation[] | null {
  if (!Array.isArray(value) || !value.some((item) => isRecord(item) && isRecord(item.mapping))) {
    return null;
  }
  return value.flatMap((item): ChatConversation[] => {
    if (!isRecord(item) || !isRecord(item.mapping)) return [];
    const messages = Object.values(item.mapping).flatMap((node): ChatMessage[] => {
      if (!isRecord(node) || !isRecord(node.message)) return [];
      const message = node.message;
      const author = isRecord(message.author) ? message.author : null;
      const role = author?.role;
      if (role !== 'user' && role !== 'assistant') return [];
      const text = getText(message.content);
      const timestamp = getTimestamp(message.create_time, true);
      return [{ role, timestamp, text }];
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
    const messages = item.chat_messages.flatMap((entry): ChatMessage[] => {
      if (!isRecord(entry)) return [];
      const sender = entry.sender;
      if (sender !== 'human' && sender !== 'assistant') return [];
      const rawText = typeof entry.text === 'string' ? entry.text : entry.content;
      return [{
        role: sender === 'human' ? 'user' : 'assistant',
        timestamp: getTimestamp(entry.created_at),
        text: getText(rawText),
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

function collectMetrics(conversations: ChatConversation[]): ChatMetrics {
  let userMessages = 0;
  let assistantMessages = 0;
  let userWords = 0;
  let assistantWords = 0;
  let longestThread = 0;
  let daytimeCount = 0;
  let timestampCount = 0;
  const hourCounts = new Array<number>(DAY_HOURS).fill(0);
  const topicCounts = new Map<string, number>();

  for (const conversation of conversations) {
    const messages = conversation.messages;
    longestThread = Math.max(longestThread, messages.length);
    for (const message of messages) {
      if (message.role === 'user') userMessages++;
      else assistantMessages++;

      const words = message.text.match(/[\p{L}\p{N}+#.-]{3,}/gu) ?? [];
      if (message.role === 'user') userWords += words.length;
      else assistantWords += words.length;

      for (const word of words) {
        const label = TOPICS.get(normalizeTopicToken(word));
        if (label) topicCounts.set(label, (topicCounts.get(label) ?? 0) + 1);
      }

      if (message.timestamp !== null) {
        const hour = new Date(message.timestamp).getHours();
        hourCounts[hour]++;
        timestampCount++;
        if (hour >= 6 && hour < 18) daytimeCount++;
      }
    }
  }

  let peakHour = 0;
  for (let hour = 1; hour < DAY_HOURS; hour++) {
    if (hourCounts[hour] > hourCounts[peakHour]) peakHour = hour;
  }
  const daytimePercent = timestampCount > 0 ? Math.round((daytimeCount / timestampCount) * 100) : 50;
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
  };
}

function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => String(values[key] ?? ''));
}

function buildProjectFromParsed(
  parsed: unknown,
  themeId: ThemeId,
  t: AiChatMessages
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
  const slides: Slide[] = [
    {
      id: `ai-chat-hero-${now}`,
      type: 'hero',
      durationMs: 5000,
      kicker: t.heroKicker,
      badge: `${platform} ${new Date().getFullYear()}`,
      title: format(t.projectTitle, { platform }),
      subtitle: format(t.heroSubtitle, {
        conversations: metrics.conversations,
        messages: totalMessages,
      }),
    },
    {
      id: `ai-chat-stat-${now + 1}`,
      type: 'big-stat',
      durationMs: 5500,
      kicker: t.promptKicker,
      value: metrics.userMessages,
      unit: t.promptUnit,
      label: t.promptLabel,
      comparison: format(t.wordRatio, {
        userWords: metrics.userWords,
        assistantWords: metrics.assistantWords,
      }),
    },
    {
      id: `ai-chat-comparison-${now + 2}`,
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
    },
    {
      id: `ai-chat-list-${now + 3}`,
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
      id: `ai-chat-persona-${now + 4}`,
      type: 'persona',
      durationMs: 6500,
      kicker: t.personaKicker,
      archetype: persona,
      title: persona,
      description: format(t.personaDescription, { longestThread: metrics.longestThread }),
      traits: [t.traitCurious, t.traitConsistent, t.traitAnalytical],
    },
    {
      id: `ai-chat-summary-${now + 5}`,
      type: 'summary',
      durationMs: 7500,
      kicker: t.summaryKicker,
      title: t.summaryTitle,
      handle: platform,
      stats: [
        { label: t.conversationsLabel, value: String(metrics.conversations) },
        { label: t.promptsLabel, value: String(metrics.userMessages) },
        { label: t.peakHourLabel, value: `${String(metrics.peakHour).padStart(2, '0')}:00` },
        { label: t.topTopicLabel, value: metrics.topics[0]?.label ?? t.noTopic },
        { label: t.longestThreadLabel, value: String(metrics.longestThread) },
      ],
      footerNote: t.privacyFooter,
    },
  ];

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
    return buildProjectFromParsed(JSON.parse(text) as unknown, themeId, t);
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
  const project = buildProjectFromParsed(parsed, themeId, t);
  if (!project) throw new Error(t.unsupportedExport);
  return project;
}
