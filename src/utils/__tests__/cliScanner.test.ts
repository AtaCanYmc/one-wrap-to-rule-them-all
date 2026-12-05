import { describe, expect, it } from 'vitest';
import { WrapProjectSchema } from '../../schema/wrap.schema';

describe('onewrap-cli scanner', () => {
  it('scans Claude Code & Codex .jsonl logs with parallel workers into a valid WrapProject', () => {
    const fs = (
      globalThis as {
        process?: {
          getBuiltinModule?: (id: string) => {
            mkdtempSync(prefix: string): string;
            mkdirSync(p: string, opts?: { recursive?: boolean }): void;
            writeFileSync(p: string, data: string): void;
            readFileSync(p: string, enc: string): string;
            rmSync(p: string, opts?: { recursive?: boolean; force?: boolean }): void;
          };
        };
      }
    ).process?.getBuiltinModule?.('node:fs');
    const os = (
      globalThis as {
        process?: { getBuiltinModule?: (id: string) => { tmpdir(): string } };
      }
    ).process?.getBuiltinModule?.('node:os');
    const cp = (
      globalThis as {
        process?: {
          getBuiltinModule?: (id: string) => {
            execFileSync(cmd: string, args: string[], opts?: { encoding?: string }): string;
          };
        };
      }
    ).process?.getBuiltinModule?.('node:child_process');

    if (!fs || !os || !cp) return;

    const tmp = fs.mkdtempSync(`${os.tmpdir()}/onewrap-cli-`);
    try {
      const projDir = `${tmp}/my-app`;
      fs.mkdirSync(projDir, { recursive: true });
      const lines = [
        JSON.stringify({
          type: 'user',
          timestamp: '2026-03-01T21:10:00Z',
          content: 'Please help me fix TypeScript?',
        }),
        JSON.stringify({
          type: 'assistant',
          timestamp: '2026-03-01T21:11:00Z',
          model: 'claude-3-7-sonnet',
          content: [
            { type: 'text', text: "You're absolutely right." },
            { type: 'tool_use', name: 'Edit', input: { file_path: 'src/app.ts' } },
            { type: 'tool_use', name: 'mcp__github__get_issue', input: {} },
          ],
        }),
        JSON.stringify({
          type: 'user',
          timestamp: '2026-03-02T22:00:00Z',
          content: 'Thanks!',
        }),
      ].join('\n');

      // 3 files so parallel worker_threads path is exercised
      fs.writeFileSync(`${projDir}/s1.jsonl`, lines);
      fs.writeFileSync(`${projDir}/s2.jsonl`, lines);
      fs.writeFileSync(`${projDir}/s3.jsonl`, lines);

      const outFile = `${tmp}/out.json`;
      const stdout = cp.execFileSync(
        'node',
        ['packages/onewrap-cli/bin/onewrap.mjs', '--dir', tmp, '--year', '2026', '--no-open', '--out', outFile],
        { encoding: 'utf8' }
      );
      expect(stdout).toContain('#wrap=');

      const project = JSON.parse(fs.readFileSync(outFile, 'utf8'));
      expect(WrapProjectSchema.safeParse(project).success).toBe(true);
      expect(project.slides.some((s: { type: string; kicker?: string }) => s.kicker === 'TOOLBOX')).toBe(true);
      expect(project.slides.some((s: { type: string; kicker?: string }) => s.kicker === 'LANGUAGES')).toBe(true);
      expect(project.slides.some((s: { type: string; kicker?: string }) => s.kicker === 'TOP PROJECTS')).toBe(true);
      expect(project.slides.some((s: { type: string; kicker?: string }) => s.kicker === 'THE RECEIPTS')).toBe(true);

      const safeOut = `${tmp}/safe.json`;
      cp.execFileSync(
        'node',
        ['packages/onewrap-cli/bin/onewrap.mjs', '--dir', tmp, '--year', '2026', '--share-safe', '--no-open', '--out', safeOut],
        { encoding: 'utf8' }
      );
      const safeProject = JSON.parse(fs.readFileSync(safeOut, 'utf8'));
      expect(safeProject.slides.some((s: { kicker?: string }) => s.kicker === 'TOP PROJECTS')).toBe(false);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
