import { WrapProjectSchema, type Slide, type ThemeId, type WrapProject } from '../schema/wrap.schema';

export interface PromptToWrapResult {
  project: WrapProject;
  source: 'remote' | 'local';
}

export interface ByokLlmConfig {
  baseUrl: string;
  model: string;
  apiKey: string;
}

const ALLOWED_BASE_URL_RE = /^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$))/i;

const SYSTEM_PROMPT = `You convert user text into a valid OneWrap JSON object.
Return ONLY raw JSON matching this schema:
{
  "id": "string (1-64 chars)",
  "title": "string (1-120 chars)",
  "themeId": "spotify-2027-acid" | "editorial-noir" | "vapor-sunset" | "cyber-brutalism" | "swiss-crimson" | "matcha-studio" | "terracotta-warm" | "cobalt-gold",
  "slides": [
    { "id": "s1", "type": "hero", "durationMs": 5000, "kicker": "string", "badge": "string", "title": "string", "subtitle": "string" },
    { "id": "s2", "type": "big-stat", "durationMs": 5500, "kicker": "string", "value": 123, "unit": "string", "label": "string", "comparison": "string" },
    { "id": "s3", "type": "comparison", "durationMs": 6000, "kicker": "string", "title": "string", "beforeLabel": "string", "beforeValue": "string", "afterLabel": "string", "afterValue": "string", "deltaLabel": "string", "beforePercent": 40, "afterPercent": 100 },
    { "id": "s4", "type": "top-list", "durationMs": 6500, "kicker": "string", "title": "string", "items": [{ "rank": 1, "title": "string", "metric": "string" }] },
    { "id": "s5", "type": "persona", "durationMs": 6000, "kicker": "string", "archetype": "string", "title": "string", "description": "string", "traits": ["string"] },
    { "id": "s6", "type": "summary", "durationMs": 7500, "kicker": "string", "title": "string", "handle": "string", "stats": [{ "label": "string", "value": "string" }], "footerNote": "onewrap.app" }
  ]
}
Write all text in the same language as the user's input.`;

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

function extractPayloadCandidate(data: unknown): unknown {
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    if ('wrap' in record && record.wrap) return record.wrap;
    if (Array.isArray(record.choices) && record.choices[0]) {
      const choice = record.choices[0] as { message?: { content?: string } };
      const content = choice.message?.content;
      if (typeof content === 'string') {
        return JSON.parse(stripCodeFences(content));
      }
    }
  }
  return data;
}

// ponytail: heuristic local parser when VITE_LLM_API_URL is unset; replace with server LLM for semantic extraction
function buildLocalWrapFromPrompt(prompt: string, themeId: ThemeId): WrapProject {
  const clean = prompt.trim().replace(/\s+/g, ' ');
  const parts = clean
    .split(/[,.;\n]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const numbers = [...clean.matchAll(/(\d+(?:[.,]\d+)?)/g)].map((m) =>
    Number(m[1].replace(',', '.'))
  );
  const percents = [...clean.matchAll(/%\s*(\d+(?:[.,]\d+)?)|(\d+(?:[.,]\d+)?)\s*%/g)].map(
    (m) => Number((m[1] ?? m[2]).replace(',', '.'))
  );

  const primaryStat = numbers[0] ?? 100;
  const titleText = (parts[0] ?? 'Özel Yıl Özeti').slice(0, 120);
  const slides: Slide[] = [
    {
      id: `hero-${Date.now()}`,
      type: 'hero',
      durationMs: 5000,
      kicker: 'METİNDEN ÖZET',
      badge: 'ONEWRAP',
      title: titleText,
      subtitle: (parts[1] ?? clean).slice(0, 380),
    },
    {
      id: `stat-${Date.now() + 1}`,
      type: 'big-stat',
      durationMs: 5500,
      kicker: 'ÖNE ÇIKAN SAYI',
      value: Number.isFinite(primaryStat) ? primaryStat : 100,
      unit: 'birim',
      label: (parts[0] ?? 'Metinden çıkarılan ana metrik').slice(0, 150),
      comparison: parts[1]?.slice(0, 200),
    },
  ];

  if (percents.length >= 1) {
    const afterPct = Math.min(100, Math.max(0, percents[0]));
    const beforePct = Math.min(100, Math.max(0, percents[1] ?? Math.round(afterPct * 0.6)));
    slides.push({
      id: `comp-${Date.now() + 2}`,
      type: 'comparison',
      durationMs: 6000,
      kicker: 'KARŞILAŞTIRMA',
      title: 'Önce ve Sonra Dengesi',
      beforeLabel: 'Önce',
      beforeValue: `%${beforePct}`,
      afterLabel: 'Sonra',
      afterValue: `%${afterPct}`,
      deltaLabel: `+${Math.max(0, Math.round(afterPct - beforePct))}%`,
      beforePercent: beforePct,
      afterPercent: afterPct,
    });
  }

  if (parts.length >= 2) {
    slides.push({
      id: `list-${Date.now() + 3}`,
      type: 'top-list',
      durationMs: 6000,
      kicker: 'ÖNE ÇIKANLAR',
      title: 'Metindeki Ana Başlıklar',
      items: parts.slice(0, 5).map((item, idx) => ({
        rank: idx + 1,
        title: item.slice(0, 75),
        metric: `#${idx + 1}`,
      })),
    });
  }

  slides.push({
    id: `summary-${Date.now() + 4}`,
    type: 'summary',
    durationMs: 7500,
    kicker: 'ÖZET KARTI',
    title: titleText,
    handle: '@onewrap',
    stats: [
      { label: 'Ana Sayı', value: String(primaryStat) },
      { label: 'Slayt', value: String(slides.length + 1) },
      { label: 'Satır', value: String(parts.length) },
      { label: 'Mod', value: 'Yerel' },
    ],
    footerNote: 'onewrap.app ile oluşturuldu',
  });

  return WrapProjectSchema.parse({
    id: `prompt-${Date.now()}`,
    title: titleText.slice(0, 60),
    themeId,
    slides,
  });
}

export async function generateWrapFromPrompt(
  prompt: string,
  currentThemeId: ThemeId,
  byok?: ByokLlmConfig
): Promise<PromptToWrapResult> {
  const trimmed = prompt.trim();
  if (!trimmed) {
    throw new Error('Lütfen önce kısa bir metin yazın.');
  }

  const byokBase = byok?.baseUrl.trim() ?? '';
  const byokKey = byok?.apiKey.trim() ?? '';
  const isLocalhost = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(byokBase);

  if (byok && (byokKey.length > 0 || isLocalhost)) {
    if (!ALLOWED_BASE_URL_RE.test(byokBase)) {
      throw new Error('Base URL https:// veya localhost olmalıdır.');
    }

    const cleanBase = byokBase.replace(/\/+$/, '');
    const endpoint = cleanBase.endsWith('/chat/completions')
      ? cleanBase
      : `${cleanBase}/chat/completions`;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (byokKey) {
      headers.Authorization = `Bearer ${byokKey}`;
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: byok.model.trim() || 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          {
            role: 'user',
            content: `themeId: "${currentThemeId}"\n\n${trimmed}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!res.ok) {
      throw new Error(`LLM API hatası (${res.status})`);
    }

    const raw = await res.json();
    const candidate = extractPayloadCandidate(raw);
    const parsed = WrapProjectSchema.safeParse(candidate);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'LLM yanıtı şemaya uymuyor.');
    }

    return { project: parsed.data, source: 'remote' };
  }

function parseConfiguredEndpoint(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.hostname === 'api.example.com') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

  const apiUrl = import.meta.env.VITE_LLM_API_URL?.trim();
  const model = import.meta.env.VITE_LLM_MODEL?.trim() || 'gemini-2.5-flash';
  const endpointUrl = parseConfiguredEndpoint(apiUrl);

  if (endpointUrl) {
    const res = await fetch(endpointUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: trimmed, model, themeId: currentThemeId }),
      signal: AbortSignal.timeout(25_000),
    });

    if (!res.ok) {
      throw new Error(`Endpoint hatası (${res.status})`);
    }

    const raw = await res.json();
    const candidate = extractPayloadCandidate(raw);
    const parsed = WrapProjectSchema.safeParse(candidate);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'LLM yanıtı şemaya uymuyor.');
    }

    return { project: parsed.data, source: 'remote' };
  }

  return {
    project: buildLocalWrapFromPrompt(trimmed, currentThemeId),
    source: 'local',
  };
}
