#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import LZString from 'lz-string';
import { scanFiles } from './scan-worker.mjs';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(`onewrap-cli — Local Agent Wrapped
Scans Claude Code (~/.claude/projects) and Codex (~/.codex/sessions) .jsonl logs
offline using parallel worker threads and opens a 9:16 OneWrap story.

Usage:
  npx onewrap-cli [options]

Options:
  --year <YYYY>   Filter sessions by year (default: current year)
  --url <origin>  Target OneWrap URL (default: https://atacanymc.github.io/one-wrap-to-rule-them-all/)
  --dir <path>    Scan a custom directory of .jsonl files
  --out <file>    Write the generated WrapProject JSON to a file
  --share-safe    Omit project folder names from generated slides
  --no-open       Print the #wrap= URL without opening the browser
  --help, -h      Show this help`);
  process.exit(0);
}

const getArg = (name, fallback) => {
  const idx = args.indexOf(`--${name}`);
  return idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith('--') ? args[idx + 1] : fallback;
};

const YEAR = Number(getArg('year', new Date().getFullYear()));
const BASE_URL = String(getArg('url', 'https://atacanymc.github.io/one-wrap-to-rule-them-all/')).replace(/#.*$/, '');
const CUSTOM_DIR = getArg('dir', null);
const OUT_FILE = getArg('out', null);
const SHARE_SAFE = args.includes('--share-safe');
const NO_OPEN = args.includes('--no-open');

function walkJsonl(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkJsonl(full, out);
    else if (entry.name.endsWith('.jsonl')) {
      try {
        const st = fs.statSync(full);
        if (new Date(st.mtimeMs).getFullYear() >= YEAR) out.push(full);
      } catch {
        // Ignore unreadable files
      }
    }
  }
  return out;
}

const allFiles = CUSTOM_DIR
  ? walkJsonl(path.resolve(CUSTOM_DIR))
  : [
      ...walkJsonl(path.join(os.homedir(), '.claude', 'projects')),
      ...walkJsonl(path.join(os.homedir(), '.codex', 'sessions')),
    ];

if (allFiles.length === 0) {
  console.error(`No Claude Code or Codex .jsonl sessions found for ${YEAR}.`);
  process.exit(1);
}

const mergeCounts = (target, source) => {
  for (const [k, v] of Object.entries(source)) target[k] = (target[k] || 0) + v;
};

async function runScan(files) {
  if (files.length <= 2) return [scanFiles(files, YEAR)];
  const nWorkers = Math.max(1, Math.min(4, (os.cpus()?.length || 2) - 1, files.length));
  const buckets = Array.from({ length: nWorkers }, () => []);
  files.forEach((f, idx) => buckets[idx % nWorkers].push(f));
  const workerPath = fileURLToPath(new URL('./scan-worker.mjs', import.meta.url));
  return Promise.all(
    buckets
      .filter((b) => b.length > 0)
      .map(
        (b) =>
          new Promise((resolve, reject) => {
            const w = new Worker(workerPath, { workerData: { files: b, year: YEAR } });
            w.on('message', resolve);
            w.on('error', reject);
          })
      )
  );
}

const parts = await runScan(allFiles);
const merged = {
  sessions: 0,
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

for (const p of parts) {
  merged.sessions += p.sessions;
  merged.userPrompts += p.userPrompts;
  merged.assistantReplies += p.assistantReplies;
  merged.userWords += p.userWords;
  merged.assistantWords += p.assistantWords;
  for (let i = 0; i < 24; i++) merged.hourCounts[i] += p.hourCounts[i];
  for (let i = 0; i < 168; i++) merged.weeklyHourGrid[i] += p.weeklyHourGrid[i];
  mergeCounts(merged.dayCounts, p.dayCounts);
  mergeCounts(merged.monthCounts, p.monthCounts);
  mergeCounts(merged.toolCounts, p.toolCounts);
  mergeCounts(merged.languageCounts, p.languageCounts);
  mergeCounts(merged.projectCounts, p.projectCounts);
  mergeCounts(merged.modelCounts, p.modelCounts);
  mergeCounts(merged.receipts, p.receipts);
  if (p.firstDateMs !== null && (merged.firstDateMs === null || p.firstDateMs < merged.firstDateMs)) {
    merged.firstDateMs = p.firstDateMs;
  }
  if (p.lastDateMs !== null && (merged.lastDateMs === null || p.lastDateMs > merged.lastDateMs)) {
    merged.lastDateMs = p.lastDateMs;
  }
}

const topN = (obj, n = 5) =>
  Object.entries(obj)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n);

const sortedDays = Object.keys(merged.dayCounts).sort();
let longestStreak = sortedDays.length > 0 ? 1 : 0;
let curStreak = 1;
for (let i = 1; i < sortedDays.length; i++) {
  if (Date.parse(`${sortedDays[i]}T00:00:00Z`) - Date.parse(`${sortedDays[i - 1]}T00:00:00Z`) === 86_400_000) {
    curStreak++;
    if (curStreak > longestStreak) longestStreak = curStreak;
  } else {
    curStreak = 1;
  }
}

let peakHour = 0;
for (let h = 1; h < 24; h++) if (merged.hourCounts[h] > merged.hourCounts[peakHour]) peakHour = h;

let peakGridIdx = 0;
for (let i = 1; i < 168; i++) if (merged.weeklyHourGrid[i] > merged.weeklyHourGrid[peakGridIdx]) peakGridIdx = i;
const maxGrid = Math.max(...merged.weeklyHourGrid, 1);
const heatLevels = merged.weeklyHourGrid.map((v) =>
  v === 0 ? 0 : Math.min(4, Math.ceil((v / maxGrid) * 4))
);

const topTools = topN(merged.toolCounts, 5);
const topLangs = topN(merged.languageCounts, 5);
const topProjects = topN(merged.projectCounts, 5);
const topModels = topN(merged.modelCounts, 5);

const receiptLabels = {
  please: 'Said "please"',
  thanks: 'Said "thank you"',
  sorry: 'Apologized',
  questions: 'Questions asked',
  pushback: 'Pushbacks',
  assistantAgree: '"You\'re right" replies',
};
const topReceipts = topN(merged.receipts, 5).filter(([, c]) => c > 0);

const now = Date.now();
const slides = [
  {
    id: `cli-hero-${now}`,
    type: 'hero',
    durationMs: 5000,
    kicker: 'LOCAL AGENT RECAP',
    badge: `CLI ${YEAR}`,
    title: 'Your Coding Agent Year',
    subtitle: `${merged.sessions} sessions · ${sortedDays.length} active days · Offline scan`,
  },
];

if (merged.userPrompts >= 5) {
  slides.push({
    id: `cli-quiz-${now + 1}`,
    type: 'quiz',
    durationMs: 6500,
    kicker: 'QUICK GUESS',
    question: 'How many prompts did you send to local coding agents?',
    options: [
      String(Math.max(1, Math.round(merged.userPrompts * 0.6))),
      String(merged.userPrompts),
      String(Math.round(merged.userPrompts * 1.5)),
    ],
    correctIndex: 1,
    revealValue: `${merged.userPrompts.toLocaleString('en-US')} prompts`,
    revealNote: `${merged.assistantReplies.toLocaleString('en-US')} assistant replies`,
  });
}

slides.push({
  id: `cli-stat-${now + 2}`,
  type: 'big-stat',
  durationMs: 5500,
  kicker: 'PROMPTS SENT',
  value: Math.max(1, merged.userPrompts),
  unit: 'prompts',
  label: 'Total prompts across Claude Code & Codex',
  comparison: `${merged.userWords.toLocaleString('en-US')} user words · Peak ${String(peakHour).padStart(2, '0')}:00`,
});

if (sortedDays.length >= 2) {
  slides.push({
    id: `cli-streak-${now + 3}`,
    type: 'big-stat',
    durationMs: 5500,
    kicker: 'ACTIVE STREAK',
    value: longestStreak,
    unit: 'day streak',
    label: 'Longest consecutive-day coding run',
    comparison: `Active across ${sortedDays.length} days`,
  });
}

slides.push({
  id: `cli-heat-${now + 4}`,
  type: 'heatmap',
  durationMs: 6500,
  kicker: 'WEEKLY RHYTHM',
  title: 'Day & Hour Intensity',
  variant: 'weekly-hours',
  columns: 24,
  rows: 7,
  levels: heatLevels,
  peakCell: {
    index: peakGridIdx,
    label: `Peak ${String(peakGridIdx % 24).padStart(2, '0')}:00 (${merged.weeklyHourGrid[peakGridIdx]} events)`,
  },
  legendLow: 'Low',
  legendHigh: 'High',
});

if (topTools.length > 0) {
  slides.push({
    id: `cli-tools-${now + 5}`,
    type: 'top-list',
    durationMs: 6000,
    kicker: 'TOOLBOX',
    title: 'Most Used Agent Tools',
    items: topTools.map(([name, count], idx) => ({
      rank: idx + 1,
      title: name,
      metric: `${count}x`,
    })),
  });
}

if (topLangs.length > 0) {
  slides.push({
    id: `cli-langs-${now + 6}`,
    type: 'top-list',
    durationMs: 6000,
    kicker: 'LANGUAGES',
    title: 'Top Languages Touched',
    items: topLangs.map(([name, count], idx) => ({
      rank: idx + 1,
      title: name,
      metric: `${count}x`,
    })),
  });
}

if (!SHARE_SAFE && topProjects.length > 0) {
  slides.push({
    id: `cli-projects-${now + 7}`,
    type: 'top-list',
    durationMs: 6000,
    kicker: 'TOP PROJECTS',
    title: 'Most Active Workspaces',
    items: topProjects.map(([name, count], idx) => ({
      rank: idx + 1,
      title: name,
      metric: `${count} sessions`,
    })),
  });
}

if (topReceipts.length > 0) {
  slides.push({
    id: `cli-receipts-${now + 8}`,
    type: 'top-list',
    durationMs: 6000,
    kicker: 'THE RECEIPTS',
    title: 'Micro-Habit Counters',
    items: topReceipts.map(([key, count], idx) => ({
      rank: idx + 1,
      title: receiptLabels[key] || key,
      metric: `${count}x`,
    })),
  });
}

const nightCount = merged.hourCounts.slice(18).reduce((a, b) => a + b, 0) + merged.hourCounts.slice(0, 6).reduce((a, b) => a + b, 0);
const totalEvents = merged.hourCounts.reduce((a, b) => a + b, 0) || 1;
const nightPct = Math.round((nightCount / totalEvents) * 100);
const code = `${nightPct >= 50 ? 'N' : 'D'}${topTools.length > 0 ? 'B' : 'E'}${merged.receipts.please + merged.receipts.thanks >= 2 ? 'P' : 'C'}${longestStreak >= 5 ? 'S' : 'M'}`;

slides.push(
  {
    id: `cli-persona-${now + 9}`,
    type: 'persona',
    durationMs: 6500,
    kicker: 'AGENT ARCHETYPE',
    archetype: nightPct >= 55 ? 'NIGHT ARCHITECT' : 'SYSTEM BUILDER',
    code,
    title: nightPct >= 55 ? 'After-Hours Shipper' : 'Focused Automator',
    description: `${merged.sessions} local agent sessions across ${sortedDays.length} active days.`,
    traits: [`Peak ${String(peakHour).padStart(2, '0')}:00`, `${longestStreak}d Streak`, topLangs[0]?.[0] ?? 'Code'],
    traitScores: [
      { label: 'Night Focus', score: nightPct },
      { label: 'Tooling', score: Math.min(100, topTools.length * 20) },
      { label: 'Consistency', score: Math.min(100, Math.round((longestStreak / Math.max(sortedDays.length, 1)) * 100)) },
    ],
  },
  {
    id: `cli-summary-${now + 10}`,
    type: 'summary',
    durationMs: 7500,
    kicker: 'AGENT SCORECARD',
    title: `Agent Wrapped ${YEAR}`,
    handle: SHARE_SAFE ? 'Private CLI' : 'Local CLI',
    stats: [
      { label: 'Sessions', value: String(merged.sessions) },
      { label: 'Prompts', value: String(merged.userPrompts) },
      { label: 'Best Streak', value: `${longestStreak} days` },
      { label: 'Top Tool', value: topTools[0]?.[0] ?? '-' },
      { label: 'Top Language', value: topLangs[0]?.[0] ?? '-' },
      { label: 'Top Model', value: topModels[0]?.[0] ?? '-' },
    ],
    footerNote: 'Scanned locally · Zero data uploaded',
  }
);

const project = {
  id: `cli-agent-${now}`,
  title: `Agent Wrapped ${YEAR}`,
  themeId: 'spotify-2027-acid',
  slides,
};

if (OUT_FILE) {
  fs.writeFileSync(path.resolve(OUT_FILE), JSON.stringify(project, null, 2));
}

const hash = LZString.compressToEncodedURIComponent(JSON.stringify(project));
const url = `${BASE_URL}#wrap=${hash}`;
console.log(url);

if (!NO_OPEN) {
  const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start' : 'xdg-open';
  try {
    execSync(`${cmd} "${url}"`, { stdio: 'ignore' });
  } catch {
    // Ignore browser launch errors
  }
}
