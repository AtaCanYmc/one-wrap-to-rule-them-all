import { describe, expect, it } from 'vitest';
import { WrapProjectSchema } from '../../schema/wrap.schema';
import { fetchGithubWrap } from '../githubWrap';
import { fetchDevtoWrap } from '../devtoWrap';
import { fetchNpmWrap } from '../npmWrap';
import { fetchPyPIWrap } from '../pypiWrap';
import { fetchDiscogsWrap } from '../discogsWrap';
import { parseTabularImport } from '../importers';

const env =
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
const runIntegration = env.RUN_INTEGRATION_TESTS === 'true';
const describeIntegration = runIntegration ? describe : describe.skip;

describeIntegration('Live API integration tests', () => {
  it('fetches real GitHub wrap data (with optional TEST_GITHUB_PAT)', async () => {
    const username = env.TEST_GITHUB_USERNAME || 'octocat';
    const token = env.TEST_GITHUB_PAT || undefined;

    const wrap = await fetchGithubWrap(username, 'spotify-2027-acid', token, 'en');
    expect(wrap.id).toContain('gh-');
    expect(wrap.slides.length).toBeGreaterThanOrEqual(4);
  }, 20_000);

  it('fetches real Dev.to wrap data', async () => {
    const username = env.TEST_DEVTO_USERNAME || 'ben';

    const wrap = await fetchDevtoWrap(username, 'editorial-noir', 'en');
    expect(wrap.id).toBe(`devto-${username.toLowerCase()}`);
    expect(wrap.slides).toHaveLength(5);
  }, 20_000);

  it('fetches real npm wrap data', async () => {
    const maintainer = env.TEST_NPM_MAINTAINER;
    const pkg = env.TEST_NPM_PACKAGE || 'zod';

    const wrap = maintainer
      ? await fetchNpmWrap(maintainer, 'spotify-2027-acid', 'en', 'maintainer')
      : await fetchNpmWrap(pkg, 'spotify-2027-acid', 'en', 'package');
    expect(wrap.id).toContain('npm-');
    expect(wrap.slides.length).toBeGreaterThanOrEqual(4);
  }, 20_000);

  it('fetches real PyPI wrap data', async () => {
    const pkg = env.TEST_PYPI_PACKAGE || 'requests';

    const wrap = await fetchPyPIWrap(pkg, 'cobalt-gold', 'en');
    expect(wrap.id).toContain('pypi-');
    expect(wrap.slides.length).toBeGreaterThanOrEqual(4);
  }, 20_000);

  it('fetches real Discogs wrap data', async () => {
    const fs = (
      globalThis as {
        process?: {
          getBuiltinModule?: (id: string) => {
            existsSync(path: string): boolean;
            readFileSync(path: string, encoding: string): string;
          };
        };
      }
    ).process?.getBuiltinModule?.('node:fs');
    const csvPath =
      env.TEST_DISCOGS_CSV_PATH ||
      (fs?.existsSync('test-fixtures/discogs-collection.csv')
        ? 'test-fixtures/discogs-collection.csv'
        : undefined);
    if (csvPath && fs) {
      const csvText = fs.readFileSync(csvPath, 'utf8');
      const filename = csvPath.split(/[/\\]/).pop() || 'discogs-collection.csv';
      const wrap = parseTabularImport(csvText, filename, 'terracotta-warm', 'en');
      expect(WrapProjectSchema.safeParse(wrap).success).toBe(true);
      expect(wrap.id).toContain('discogs-');
      expect(wrap.slides.length).toBeGreaterThanOrEqual(4);
      expect(wrap.slides[0].kicker).toBe('YOUR RECORD COLLECTION');
      return;
    }

    const username = env.TEST_DISCOGS_USERNAME || 'AtaCanYmc';
    const wrap = await fetchDiscogsWrap(username, 'terracotta-warm', 'en');
    expect(wrap.id).toContain('discogs-');
    expect(wrap.slides.length).toBeGreaterThanOrEqual(4);
  }, 20_000);
});
