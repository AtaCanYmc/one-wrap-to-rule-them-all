import { afterEach, describe, expect, it, vi } from 'vitest';
import { WrapProjectSchema } from '../schema/wrap.schema';
import { computeWeightedLanguages, fetchGithubWrap, getCommitRank } from './githubWrap';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('githubWrap', () => {
  it('builds a valid WrapProject from public GitHub REST API responses', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith('/users/octocat')) {
        return new Response(
          JSON.stringify({ login: 'octocat', name: 'The Octocat', public_repos: 8, followers: 100 }),
          { status: 200 }
        );
      }
      if (url.includes('/repos?')) {
        return new Response(
          JSON.stringify([
            { name: 'Hello-World', stargazers_count: 42, language: 'TypeScript', fork: false },
          ]),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify([{ type: 'PushEvent', payload: { commits: [{}, {}] } }]), {
        status: 200,
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const wrap = await fetchGithubWrap('octocat', 'cyber-brutalism', undefined, 'en');
    expect(WrapProjectSchema.safeParse(wrap).success).toBe(true);
    expect(wrap.id).toBe('gh-octocat');
    expect(wrap.title).toBe('@octocat GitHub Wrapped');
    expect(wrap.slides[0]).toMatchObject({
      kicker: 'GITHUB RECAP',
      badge: `GITHUB ${new Date().getFullYear()}`,
    });
    expect(wrap.slides[1]).toMatchObject({
      kicker: 'TOTAL STARS',
      unit: 'stars',
      label: 'Total repository stars',
    });
  });

  it('throws on 404 user not found', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }))
    );
    await expect(fetchGithubWrap('missing-user-xyz', 'editorial-noir')).rejects.toThrow();
  });

  it('uses GraphQL endpoint when PAT is provided', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      expect(url).toBe('https://api.github.com/graphql');
      expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer ghp_test123');
      return new Response(
        JSON.stringify({
          data: {
            user: {
              login: 'octocat',
              name: 'Octocat',
              followers: { totalCount: 50 },
              publicRepos: { totalCount: 10 },
              privateRepos: { totalCount: 2 },
              repositories: {
                totalCount: 12,
                nodes: [
                  {
                    name: 'private-app',
                    stargazers: { totalCount: 15 },
                    isPrivate: true,
                    primaryLanguage: { name: 'TypeScript' },
                  },
                ],
              },
              contributionsCollection: {
                totalCommitContributions: 420,
                totalPullRequestContributions: 35,
                contributionCalendar: {
                  totalContributions: 510,
                  weeks: [
                    {
                      contributionDays: [
                        { contributionCount: 5, date: '2026-01-01' },
                        { contributionCount: 8, date: '2026-01-02' },
                      ],
                    },
                  ],
                },
              },
            },
          },
        }),
        { status: 200 }
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const wrap = await fetchGithubWrap('octocat', 'cobalt-gold', 'ghp_test123', 'en');
    expect(WrapProjectSchema.safeParse(wrap).success).toBe(true);
    expect(wrap.slides.length).toBeGreaterThanOrEqual(4);
    expect(wrap.slides[0]).toMatchObject({
      kicker: 'GITHUB, 365 DAYS',
      badge: `GRAPHQL ${new Date().getFullYear()}`,
    });
    expect(wrap.slides[1]).toMatchObject({
      kicker: '365 DAYS OF CONTRIBUTIONS',
      unit: 'contributions',
    });
  });

  it('computes commit percentile ranks for en and tr', () => {
    expect(getCommitRank(5200, 'en')).toBe('Top 1%');
    expect(getCommitRank(1200, 'tr')).toBe('İlk %5');
    expect(getCommitRank(25, 'en')).toBe('Active');
  });

  it('weights top languages by sqrt(commits) and falls back when < 3 commits', () => {
    const weighted = computeWeightedLanguages(
      [
        {
          repository: {
            name: 'mono',
            isPrivate: false,
            primaryLanguage: { name: 'Python' },
            languages: { totalSize: 100, edges: [{ size: 100, node: { name: 'Python' } }] },
          },
          contributions: { totalCount: 100 }, // sqrt = 10
        },
        {
          repository: {
            name: 'side',
            isPrivate: false,
            primaryLanguage: { name: 'Rust' },
            languages: { totalSize: 100, edges: [{ size: 100, node: { name: 'Rust' } }] },
          },
          contributions: { totalCount: 25 }, // sqrt = 5
        },
      ],
      []
    );
    expect(weighted.weighted).toBe(true);
    expect(weighted.items[0][0]).toBe('Python');
    expect(weighted.items[0][1]).toBe(67);
    expect(weighted.items[1]).toEqual(['Rust', 33]);

    const fallback = computeWeightedLanguages(
      [
        {
          repository: { name: 'tiny', isPrivate: false, primaryLanguage: { name: 'Go' } },
          contributions: { totalCount: 2 },
        },
      ],
      [{ primaryLanguage: { name: 'TypeScript' } }, { primaryLanguage: { name: 'TypeScript' } }]
    );
    expect(fallback.weighted).toBe(false);
    expect(fallback.items[0]).toEqual(['TypeScript', 2]);
  });

  it('passes targetYear to GraphQL and includes Rank in summary', async () => {
    let capturedBody: { variables?: { from?: string; to?: string } } = {};
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === 'https://api.github.com/graphql') {
          capturedBody = JSON.parse(String(init?.body ?? '{}'));
        }
        return new Response(
          JSON.stringify({
            data: {
              user: {
                login: 'octocat',
                name: 'Octocat',
                followers: { totalCount: 50 },
                publicRepos: { totalCount: 10 },
                privateRepos: { totalCount: 2 },
                repositories: {
                  nodes: [{ name: 'app', stargazerCount: 15, primaryLanguage: { name: 'TypeScript' } }],
                },
                contributionsCollection: {
                  commitContributionsByRepository: [
                    {
                      repository: {
                        name: 'app',
                        isPrivate: false,
                        primaryLanguage: { name: 'TypeScript' },
                        languages: { totalSize: 100, edges: [{ size: 100, node: { name: 'TypeScript' } }] },
                      },
                      contributions: { totalCount: 60 },
                    },
                  ],
                  contributionCalendar: {
                    totalContributions: 1200,
                    weeks: [{ contributionDays: [{ contributionCount: 5 }] }],
                  },
                },
              },
            },
          }),
          { status: 200 }
        );
      })
    );

    const wrap = await fetchGithubWrap('octocat', 'cobalt-gold', 'ghp_test123', 'en', 2025);
    expect(capturedBody.variables?.from).toBe('2025-01-01T00:00:00Z');
    expect(capturedBody.variables?.to).toBe('2025-12-31T23:59:59Z');
    expect(wrap.slides[0]).toMatchObject({ badge: 'GRAPHQL 2025' });
    const summary = wrap.slides.find((s) => s.type === 'summary');
    expect(summary && 'stats' in summary ? summary.stats : []).toContainEqual({
      label: 'Rank',
      value: 'Top 5%',
    });
  });
});
