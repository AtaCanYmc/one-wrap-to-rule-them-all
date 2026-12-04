#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import LZString from 'lz-string';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(`OneWrap Local Agent CLI
Scans local Claude Code (~/.claude/projects) and Codex (~/.codex/sessions) .jsonl logs
and opens a privacy-first 9:16 wrap in OneWrap.

Usage:
  npx onewrap [options]

Options:
  --year <YYYY>   Filter sessions by year (default: current year)
  --url <origin>  Target OneWrap URL (default: https://onewrap.app/)
  --no-open       Print the #wrap= URL without opening the browser
  --help, -h      Show this help`);
  process.exit(0);
}

const getArg = (name, fallback) => {
  const idx = args.indexOf(`--${name}`);
  return idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith('--') ? args[idx + 1] : fallback;
};

const YEAR = Number(getArg('year', new Date().getFullYear()));
const BASE_URL = String(getArg('url', 'https://onewrap.app/')).replace(/#.*$/, '');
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

const claudeFiles = walkJsonl(path.join(os.homedir(), '.claude', 'projects'));
const codexFiles = walkJsonl(path.join(os.homedir(), '.codex', 'sessions'));
const allFiles = [...claudeFiles, ...codexFiles];

if (allFiles.length === 0) {
  console.error(`No Claude Code or Codex .jsonl sessions found for ${YEAR}.`);
  process.exit(1);
}

let userPrompts = 0;
let assistantReplies = 0;
const hourCounts = new Array(24).fill(0);
const days = new Set();

for (const file of allFiles) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const obj = JSON.parse(line);
      const role = obj.type === 'user' || obj.role === 'user' ? 'user' : obj.type === 'assistant' || obj.role === 'assistant' ? 'assistant' : null;
      if (!role) continue;
      if (role === 'user') userPrompts++;
      else assistantReplies++;
      const ts = obj.timestamp ? Date.parse(obj.timestamp) : NaN;
      if (Number.isFinite(ts)) {
        const d = new Date(ts);
        if (d.getFullYear() === YEAR) {
          hourCounts[d.getHours()]++;
          days.add(d.toISOString().slice(0, 10));
        }
      }
    } catch {
      // Skip malformed JSONL lines
    }
  }
}

let peakHour = 0;
for (let h = 1; h < 24; h++) if (hourCounts[h] > hourCounts[peakHour]) peakHour = h;

const now = Date.now();
const project = {
  id: `cli-agent-${now}`,
  title: `Agent Wrapped ${YEAR}`,
  themeId: 'spotify-2027-acid',
  slides: [
    {
      id: `hero-${now}`,
      type: 'hero',
      durationMs: 5000,
      kicker: 'LOCAL AGENT RECAP',
      badge: `CLI ${YEAR}`,
      title: 'Your Local AI Sessions',
      subtitle: `${allFiles.length} session files · ${days.size} active days · Offline scan`,
    },
    {
      id: `stat-${now + 1}`,
      type: 'big-stat',
      durationMs: 5500,
      kicker: 'PROMPTS SENT',
      value: Math.max(1, userPrompts),
      unit: 'prompts',
      label: 'Total user prompts across local agent sessions',
      comparison: `${assistantReplies.toLocaleString('en-US')} assistant replies · Peak ${String(peakHour).padStart(2, '0')}:00`,
    },
    {
      id: `spark-${now + 2}`,
      type: 'sparkline',
      durationMs: 6000,
      kicker: 'HOURLY RHYTHM',
      title: '24-Hour Coding Activity',
      headlineValue: hourCounts[peakHour].toLocaleString('en-US'),
      unit: 'events',
      points: hourCounts,
      startLabel: '00:00',
      endLabel: '23:00',
      peakLabel: `Peak ${String(peakHour).padStart(2, '0')}:00`,
      fillArea: true,
      smooth: true,
    },
    {
      id: `summary-${now + 3}`,
      type: 'summary',
      durationMs: 7500,
      kicker: 'AGENT SCORECARD',
      title: `Agent Wrapped ${YEAR}`,
      handle: 'Local CLI',
      stats: [
        { label: 'Sessions', value: String(allFiles.length) },
        { label: 'Prompts', value: String(userPrompts) },
        { label: 'Active Days', value: String(days.size) },
        { label: 'Peak Hour', value: `${String(peakHour).padStart(2, '0')}:00` },
      ],
      footerNote: 'Scanned locally · Zero data uploaded',
    },
  ],
};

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
