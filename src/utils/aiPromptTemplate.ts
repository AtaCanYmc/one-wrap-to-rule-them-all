import { WrapProjectSchema, type ThemeId, type WrapProject } from '../schema/wrap.schema';
import type { Locale } from '../i18n/types';
import { encodeWrapToHash, MAX_HASH_LENGTH, MAX_JSON_LENGTH } from './shareUrl';

const LANGUAGE_INSTRUCTIONS: Record<Locale, string> = {
  tr: 'Tüm başlıkları, etiketleri ve açıklamaları Türkçe yaz.',
  en: 'Write all titles, labels, and descriptions in English.',
  de: 'Verfasse alle Titel, Bezeichnungen und Beschreibungen auf Deutsch.',
  fr: 'Rédige tous les titres, libellés et descriptions en français.',
  es: 'Escribe todos los títulos, etiquetas y descripciones en español.',
  it: 'Scrivi tutti i titoli, le etichette e le descrizioni in italiano.',
  ru: 'Напиши все заголовки, подписи и описания на русском языке.',
  zh: '请用简体中文撰写所有标题、标签和说明。',
  ja: 'すべてのタイトル、ラベル、説明を日本語で書いてください。',
};

const PROJECT_SHAPE = `Return one JSON object with exactly this project structure:
{
  "id": "short-stable-id",
  "title": "Wrapped recap title",
  "themeId": "<selected theme>",
  "slides": [
    { "id": "hero", "type": "hero", "durationMs": 5000, "badge": "AI chat", "title": "Title", "subtitle": "Aggregated recap" },
    { "id": "stat", "type": "big-stat", "durationMs": 5500, "value": 0, "unit": "prompts", "label": "User prompts" },
    { "id": "comparison", "type": "comparison", "durationMs": 6000, "title": "Activity", "beforeLabel": "Day", "beforeValue": "0%", "afterLabel": "Night", "afterValue": "0%", "deltaLabel": "Peak hour", "beforePercent": 0, "afterPercent": 100 },
    { "id": "topics", "type": "top-list", "durationMs": 6500, "title": "Topics", "items": [{ "rank": 1, "title": "Topic", "metric": "3 mentions" }] },
    { "id": "persona", "type": "persona", "durationMs": 6500, "archetype": "Archetype", "title": "Archetype", "description": "Short description", "traits": ["Trait"] },
    { "id": "summary", "type": "summary", "durationMs": 7500, "title": "Summary", "handle": "AI chat", "stats": [{ "label": "Prompts", "value": "0" }, { "label": "Peak hour", "value": "00:00" }] }
  ]
}
Schema rules:
- A project has id (1-64 characters), title (1-120), a valid themeId, and 1-20 slides.
- Keep the JSON under 131072 UTF-8 bytes and the compressed #wrap= payload under 32768 characters.
- Valid themeId values are spotify-2027-acid, editorial-noir, vapor-sunset, cyber-brutalism, swiss-crimson, matcha-studio, terracotta-warm, and cobalt-gold.
- Optional project fields are customTheme (hex bgBase/accent and fontStyle sans/serif/mono), brandKit (name 1-60 and optional logoUrl), and soundPreset (auto, off, acid-pulse, noir-lofi, vapor-synth, cyber-arp, matcha-ambient, golden-bossa, midnight-techno, chiptune-arcade, or cinematic-swell).
- Each slide id is 1-64 characters; durationMs is an integer from 1500 to 30000.
- kicker is optional and limited to 80 characters.
- - hero requires badge (1-80), title (1-160), and subtitle (1-400).
- big-stat requires finite numeric value, unit (1-40), and label (1-160).
- comparison requires title, beforeLabel, beforeValue, afterLabel, afterValue, deltaLabel, and finite beforePercent/afterPercent from 0 to 100.
- top-list requires title and 1-5 items. Each item requires integer rank >= 1, title (1-80), metric (1-40), and optional subtext (up to 120).
- persona requires archetype (1-80), title (1-160), description (1-400), and 1-6 traits (each 1-40).
- summary requires title (1-160), handle (1-80), and 2-6 stats with label (1-40) and value (1-40).`;

export function buildAskAiWrappedPrompt(locale: Locale, themeId: ThemeId): string {
  return `Review the conversation history or memory you have with me and create a concise personal AI chat recap for OneWrap.
${LANGUAGE_INSTRUCTIONS[locale]}

Privacy and accuracy:
- Use only aggregate counts, percentages, activity hours, and broad, non-identifying topic labels.
- Do not include message excerpts, prompts, responses, names, email addresses, or other personal/private details.
- Do not invent metrics. If a number is unknown, use 0 or omit the optional detail.
- Use themeId "${themeId}" exactly. Keep the slide order and all six slide types shown below.
- Return only valid JSON. Do not wrap it in Markdown or add commentary.

${PROJECT_SHAPE.replace('<selected theme>', themeId)}`;
}

export type AiJsonResponse =
  | { success: true; project: WrapProject }
  | { success: false; error: string };

function containsPrivateText(value: unknown): boolean {
  if (typeof value === 'string') {
    const wordCount = value.match(/\p{L}+/gu)?.length ?? 0;
    const firstPerson =
      /(?:^|[^\p{L}])(?:i|me|my|mine|we|our|ours|myself|ourselves|ben|beni|benim|biz|bize|bizim|ich|mich|mein|meine|wir|unser|je|moi|mon|ma|mes|nous|yo|mí|mi|mío|nosotros|я|мне|мой|моя|мы|我|我们|私|僕|俺)(?=$|[^\p{L}])/iu;
    return (
      wordCount > 16 ||
      /[\r\n]/u.test(value) ||
      /(?:https?:\/\/|www\.)/iu.test(value) ||
      /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/iu.test(value) ||
      firstPerson.test(value)
    );
  }
  if (Array.isArray(value)) return value.some(containsPrivateText);
  if (typeof value === 'object' && value !== null) {
    return Object.values(value).some(containsPrivateText);
  }
  return false;
}

export function parseAiJsonResponse(rawText: string): AiJsonResponse {
  const withoutFence = rawText.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const firstBrace = withoutFence.indexOf('{');
  const lastBrace = withoutFence.lastIndexOf('}');
  if (firstBrace < 0 || lastBrace <= firstBrace) {
    return { success: false, error: 'No JSON object was found in the response.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(withoutFence.slice(firstBrace, lastBrace + 1)) as unknown;
  } catch {
    return { success: false, error: 'The response contains invalid JSON.' };
  }

  const result = WrapProjectSchema.safeParse(parsed);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.length > 0 ? issue.path.join('.') : 'project'}: ${issue.message}`)
      .join('\n');
    return { success: false, error: `The JSON does not match the WrapProject schema:\n${details}` };
  }
  if (containsPrivateText(result.data)) {
    return {
      success: false,
      error: 'Privacy check failed: remove personal details or chat excerpts from the JSON.',
    };
  }
  const json = JSON.stringify(result.data);
  const hashPayload = encodeWrapToHash(result.data).slice('#wrap='.length);
  if (
    new TextEncoder().encode(json).byteLength > MAX_JSON_LENGTH ||
    hashPayload.length > MAX_HASH_LENGTH
  ) {
    return {
      success: false,
      error: 'Payload limit exceeded: reduce the project size before importing it.',
    };
  }
  return { success: true, project: result.data };
}
