import fs from 'node:fs';
import path from 'node:path';
import { isMainThread, parentPort, workerData } from 'node:worker_threads';

const EXT_LANG = new Map([
  ['.ts', 'TypeScript'],
  ['.tsx', 'TypeScript'],
  ['.mts', 'TypeScript'],
  ['.py', 'Python'],
  ['.js', 'JavaScript'],
  ['.jsx', 'JavaScript'],
  ['.mjs', 'JavaScript'],
  ['.rs', 'Rust'],
  ['.go', 'Go'],
  ['.css', 'CSS'],
  ['.scss', 'CSS'],
  ['.sql', 'SQL'],
  ['.md', 'Markdown'],
  ['.sh', 'Shell'],
  ['.zsh', 'Shell'],
  ['.json', 'JSON'],
]);

const PLEASE_RE = /\b(please|lütfen|rica ederim)\b/i;
const THANKS_RE = /\b(thank you|thanks|thx|teşekkür|teşekkürler)\b/i;
const SORRY_RE = /\b(sorry|apologize|my bad|pardon|özür)\b/i;
const PUSHBACK_RE = /\b(no,|actually|wait,|wrong|instead|hayır|yanlış)\b/i;
const AGREE_RE = /\b(you(?:'re| are) (?:absolutely )?right|good catch|kesinlikle haklısın)\b/i;

function normalizeModel(raw) {
  const l = String(raw || '').toLowerCase();
  if (l.includes('opus')) return 'Claude Opus';
  if (l.includes('sonnet')) return 'Claude Sonnet';
  if (l.includes('haiku')) return 'Claude Haiku';
  if (l.includes('gpt-4o')) return 'GPT-4o';
  if (l.includes('o3')) return 'o3';
  if (l.includes('codex')) return 'Codex';
  return raw ? String(raw).slice(0, 28) : null;
}

function extractText(obj) {
  if (typeof obj.content === 'string') return obj.content;
  if (typeof obj.text === 'string') return obj.text;
  if (Array.isArray(obj.content)) {
    return obj.content
      .map((c) => (typeof c === 'string' ? c : typeof c?.text === 'string' ? c.text : ''))
      .join(' ');
  }
  if (obj.message) return extractText(obj.message);
  return '';
}

function recordPathLang(rawPath, languageCounts) {
  if (typeof rawPath !== 'string' || !rawPath) return;
  const ext = path.extname(rawPath.split(/\s+/)[0]).toLowerCase();
  const lang = EXT_LANG.get(ext);
  if (lang) languageCounts[lang] = (languageCounts[lang] || 0) + 1;
}

function recordToolUse(name, input, toolCounts, languageCounts) {
  if (!name) return;
  const label = String(name).startsWith('mcp__') ? 'MCP' : String(name).slice(0, 32);
  toolCounts[label] = (toolCounts[label] || 0) + 1;
  if (input && typeof input === 'object') {
    recordPathLang(input.file_path ?? input.path ?? input.TargetFile ?? input.command, languageCounts);
  }
}

export function scanFiles(files, targetYear) {
  const agg = {
    sessions: files.length,
    userPrompts: 0,
    assistantReplies: 0,
    userWords: 0,
    assistantWords: 0,
    hourCounts: new Array(24).fill(0),
    weeklyHourGrid: new Array(7 * 24).fill(0),
    dayCounts: {},
    monthCounts: {},
    toolCounts: {},
    languageCounts: {},
    projectCounts: {},
    modelCounts: {},
    receipts: { please: 0, thanks: 0, sorry: 0, questions: 0, pushback: 0, assistantAgree: 0 },
    firstDateMs: null,
    lastDateMs: null,
  };

  for (const file of files) {
    const projectSlug = path.basename(path.dirname(file));
    if (projectSlug && !['projects', 'sessions'].includes(projectSlug)) {
      const cleanName = projectSlug.replace(/^-Users-[^-]+-/, '').slice(0, 40) || projectSlug;
      agg.projectCounts[cleanName] = (agg.projectCounts[cleanName] || 0) + 1;
    }

    let lines;
    try {
      lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    } catch {
      continue;
    }

    for (const line of lines) {
      if (!line.trim()) continue;
      let obj;
      try {
        obj = JSON.parse(line);
      } catch {
        continue;
      }

      const ts = obj.timestamp ? Date.parse(obj.timestamp) : NaN;
      if (Number.isFinite(ts)) {
        const d = new Date(ts);
        if (d.getFullYear() !== targetYear) continue;
        if (agg.firstDateMs === null || ts < agg.firstDateMs) agg.firstDateMs = ts;
        if (agg.lastDateMs === null || ts > agg.lastDateMs) agg.lastDateMs = ts;
        const h = d.getHours();
        const monIdx = (d.getDay() + 6) % 7;
        agg.hourCounts[h]++;
        agg.weeklyHourGrid[monIdx * 24 + h]++;
        const dayKey = d.toISOString().slice(0, 10);
        agg.dayCounts[dayKey] = (agg.dayCounts[dayKey] || 0) + 1;
        const monthKey = dayKey.slice(0, 7);
        agg.monthCounts[monthKey] = (agg.monthCounts[monthKey] || 0) + 1;
      }

      const role =
        obj.type === 'user' || obj.role === 'user'
          ? 'user'
          : obj.type === 'assistant' || obj.role === 'assistant'
            ? 'assistant'
            : null;

      if (role === 'user') {
        agg.userPrompts++;
        const text = extractText(obj);
        const words = text.match(/[\p{L}\p{N}]{2,}/gu) ?? [];
        agg.userWords += words.length;
        if (PLEASE_RE.test(text)) agg.receipts.please++;
        if (THANKS_RE.test(text)) agg.receipts.thanks++;
        if (SORRY_RE.test(text)) agg.receipts.sorry++;
        if (text.includes('?')) agg.receipts.questions++;
        if (PUSHBACK_RE.test(text)) agg.receipts.pushback++;
      } else if (role === 'assistant') {
        agg.assistantReplies++;
        const text = extractText(obj);
        const words = text.match(/[\p{L}\p{N}]{2,}/gu) ?? [];
        agg.assistantWords += words.length;
        if (AGREE_RE.test(text)) agg.receipts.assistantAgree++;

        const model = normalizeModel(obj.model ?? obj.message?.model);
        if (model) agg.modelCounts[model] = (agg.modelCounts[model] || 0) + 1;

        const parts = Array.isArray(obj.content)
          ? obj.content
          : Array.isArray(obj.message?.content)
            ? obj.message.content
            : [];
        for (const part of parts) {
          if (part?.type === 'tool_use') {
            recordToolUse(part.name, part.input, agg.toolCounts, agg.languageCounts);
          }
        }
      }

      if (obj.type === 'function_call' || obj.type === 'tool_call') {
        recordToolUse(obj.name, obj.arguments, agg.toolCounts, agg.languageCounts);
      }
    }
  }

  return agg;
}

if (!isMainThread && parentPort && workerData) {
  parentPort.postMessage(scanFiles(workerData.files, workerData.year));
}
