import { describe, expect, it } from 'vitest';
import { fetchGithubWrap } from '../githubWrap';
import { fetchDevtoWrap } from '../devtoWrap';
import { fetchNpmWrap } from '../npmWrap';
import { fetchPyPIWrap } from '../pypiWrap';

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
});
