import { WrapProjectSchema, type Slide, type ThemeId, type WrapProject } from '../schema/wrap.schema';
import { quantizeLevels } from '../engine/charts/chartGeometry';
import { GITHUB_WRAP_MESSAGES, formatGithubWrapText } from '../i18n/githubWrap';
import type { Locale } from '../i18n/types';

interface GithubUser {
  login: string;
  name: string | null;
  bio: string | null;
  avatar_url: string;
  public_repos: number;
  followers: number;
}

interface GithubRepo {
  name: string;
  stargazers_count: number;
  forks_count?: number;
  language: string | null;
  fork: boolean;
  pushed_at: string;
}

interface GithubEvent {
  created_at: string;
}

const USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

export function getCommitRank(totalContributions: number, locale: Locale = 'en'): string {
  const isTr = locale === 'tr';
  if (totalContributions >= 5000) return isTr ? 'İlk %1' : 'Top 1%';
  if (totalContributions >= 2000) return isTr ? 'İlk %3' : 'Top 3%';
  if (totalContributions >= 1000) return isTr ? 'İlk %5' : 'Top 5%';
  if (totalContributions >= 500) return isTr ? 'İlk %10' : 'Top 10%';
  if (totalContributions >= 200) return isTr ? 'İlk %25' : 'Top 25%';
  if (totalContributions >= 50) return isTr ? 'İlk %50' : 'Top 50%';
  return isTr ? 'Aktif' : 'Active';
}

export interface CommitRepoEntry {
  repository: {
    name: string;
    isPrivate: boolean;
    primaryLanguage: { name: string } | null;
    languages?: {
      totalSize: number;
      edges: Array<{ size: number; node: { name: string } }>;
    } | null;
  };
  contributions: { totalCount: number };
}

export function computeWeightedLanguages(
  commitByRepo: CommitRepoEntry[],
  fallbackRepos: Array<{ primaryLanguage: { name: string } | null }>
): { weighted: boolean; items: Array<[string, number]> } {
  const yearCommits = commitByRepo.reduce((sum, item) => sum + (item.contributions?.totalCount || 0), 0);
  if (yearCommits >= 3) {
    const scores: Record<string, number> = {};
    for (const item of commitByRepo) {
      const weight = Math.sqrt(item.contributions?.totalCount || 0);
      if (weight <= 0) continue;
      const langs = item.repository.languages;
      if (langs && langs.totalSize > 0 && langs.edges?.length) {
        for (const edge of langs.edges) {
          scores[edge.node.name] = (scores[edge.node.name] || 0) + (edge.size / langs.totalSize) * weight;
        }
      } else if (item.repository.primaryLanguage?.name) {
        const name = item.repository.primaryLanguage.name;
        scores[name] = (scores[name] || 0) + weight;
      }
    }
    const entries = Object.entries(scores).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const totalScore = entries.reduce((sum, [, s]) => sum + s, 0);
    if (totalScore > 0) {
      return {
        weighted: true,
        items: entries.map(([lang, score]) => [lang, Math.max(1, Math.round((score / totalScore) * 100))]),
      };
    }
  }

  const counts = new Map<string, number>();
  for (const r of fallbackRepos) {
    if (r.primaryLanguage?.name) {
      counts.set(r.primaryLanguage.name, (counts.get(r.primaryLanguage.name) ?? 0) + 1);
    }
  }
  return {
    weighted: false,
    items: [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
  };
}

const GRAPHQL_QUERY = `
query($login: String!, $from: DateTime, $to: DateTime) {
  viewer {
    login
    publicRepos: repositories(privacy: PUBLIC, ownerAffiliations: OWNER) { totalCount }
    privateRepos: repositories(privacy: PRIVATE, ownerAffiliations: OWNER) { totalCount }
  }
  user(login: $login) {
    login
    name
    bio
    avatarUrl
    followers { totalCount }
    publicRepos: repositories(privacy: PUBLIC, ownerAffiliations: OWNER) { totalCount }
    privateRepos: repositories(privacy: PRIVATE, ownerAffiliations: OWNER) { totalCount }
    repositories(first: 100, orderBy: { field: STARGAZERS, direction: DESC }) {
      nodes {
        name
        stargazerCount
        primaryLanguage { name }
      }
    }
    contributionsCollection(from: $from, to: $to) {
      commitContributionsByRepository(maxRepositories: 10) {
        repository {
          name
          isPrivate
          primaryLanguage { name }
          languages(first: 5, orderBy: { field: SIZE, direction: DESC }) {
            totalSize
            edges {
              size
              node { name }
            }
          }
        }
        contributions {
          totalCount
        }
      }
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            contributionCount
          }
        }
      }
    }
  }
}`;

interface GraphQLUser {
  login: string;
  name: string | null;
  bio: string | null;
  avatarUrl: string;
  followers: { totalCount: number };
  publicRepos: { totalCount: number };
  privateRepos: { totalCount: number };
  repositories: {
    nodes: Array<{
      name: string;
      stargazerCount: number;
      primaryLanguage: { name: string } | null;
    }>;
  };
  contributionsCollection: {
    commitContributionsByRepository?: CommitRepoEntry[];
    contributionCalendar: {
      totalContributions: number;
      weeks: Array<{
        contributionDays: Array<{ contributionCount: number }>;
      }>;
    };
  };
}

function resolveTargetYear(targetYear?: number): number {
  const currentYear = new Date().getFullYear();
  if (typeof targetYear === 'number' && Number.isFinite(targetYear)) {
    return Math.min(currentYear, Math.max(2008, Math.trunc(targetYear)));
  }
  return currentYear;
}

async function fetchGithubGraphqlWrap(
  username: string,
  themeId: ThemeId,
  pat: string,
  locale: Locale,
  targetYear?: number
): Promise<WrapProject> {
  const copy = GITHUB_WRAP_MESSAGES[locale];
  const format = (template: string, values: Record<string, string | number>) =>
    formatGithubWrapText(template, values);
  const number = (value: number) => value.toLocaleString(locale);
  const currentYear = new Date().getFullYear();
  const year = resolveTargetYear(targetYear);
  const from = `${year}-01-01T00:00:00Z`;
  const to = year === currentYear ? new Date().toISOString() : `${year}-12-31T23:59:59Z`;

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${pat}`,
    },
    body: JSON.stringify({ query: GRAPHQL_QUERY, variables: { login: username, from, to } }),
    signal: AbortSignal.timeout(12_000),
  });

  if (res.status === 401 || res.status === 403) {
    throw new Error(copy.invalidPat);
  }
  if (!res.ok) {
    throw new Error(format(copy.graphqlError, { status: res.status }));
  }

  const json = (await res.json()) as {
    data?: {
      viewer?: {
        login: string;
        publicRepos: { totalCount: number };
        privateRepos: { totalCount: number };
      } | null;
      user: GraphQLUser | null;
    };
    errors?: Array<{ message: string }>;
  };
  if (json.errors?.length) {
    throw new Error(copy.graphqlRequestFailed);
  }
  const user = json.data?.user;
  if (!user) {
    throw new Error(format(copy.userNotFound, { login: username }));
  }

  const calendar = user.contributionsCollection.contributionCalendar;
  const days = calendar.weeks.flatMap((w) => w.contributionDays);
  let longestStreak = 0;
  let currentStreak = 0;
  for (const d of days) {
    if (d.contributionCount > 0) {
      currentStreak++;
      if (currentStreak > longestStreak) longestStreak = currentStreak;
    } else {
      currentStreak = 0;
    }
  }

  const totalStars = user.repositories.nodes.reduce((s, r) => s + r.stargazerCount, 0);
  const langResult = computeWeightedLanguages(
    user.contributionsCollection.commitContributionsByRepository ?? [],
    user.repositories.nodes
  );
  const topLangs = langResult.items;
  const commitRank = getCommitRank(calendar.totalContributions, locale);

  const isViewer =
    json.data?.viewer?.login?.toLowerCase() === user.login.toLowerCase();
  const pubCount = isViewer
    ? (json.data?.viewer?.publicRepos.totalCount ?? user.publicRepos.totalCount)
    : user.publicRepos.totalCount;
  const privCount = isViewer
    ? (json.data?.viewer?.privateRepos.totalCount ?? user.privateRepos.totalCount)
    : user.privateRepos.totalCount;
  const totalRepos = Math.max(1, pubCount + privCount);
  const pubPct = Math.round((pubCount / totalRepos) * 100);
  const privPct = 100 - pubPct;

  const now = Date.now();
  const displayName = (user.name || user.login).slice(0, 80);

  const flatCounts = calendar.weeks.slice(-53).flatMap((w) => w.contributionDays.map((d) => d.contributionCount));
  const heatmapLevels = quantizeLevels(flatCounts).slice(0, 371);
  let peakIdx = 0;
  let peakVal = 0;
  flatCounts.forEach((c, i) => {
    if (c > peakVal) {
      peakVal = c;
      peakIdx = i;
    }
  });
  const heatmapCols = Math.min(53, Math.max(4, Math.ceil(heatmapLevels.length / 7)));

  return WrapProjectSchema.parse({
    id: `gh-${user.login.toLowerCase().slice(0, 40)}`,
    title: format(copy.projectTitle, { login: user.login }),
    themeId,
    brandKit: { name: `@${user.login}`, logoUrl: user.avatarUrl },
    slides: [
      {
        id: `gh-hero-${now}`,
        type: 'hero',
        durationMs: 5000,
        kicker: copy.graphqlHeroKicker,
        badge: format(copy.graphqlBadge, { year }),
        title: displayName,
        subtitle: (user.bio || format(copy.graphqlHeroSubtitle, {
          login: user.login,
          count: number(pubCount + privCount),
        })).slice(0, 380),
      },
      {
        id: `gh-stat-${now + 1}`,
        type: 'big-stat',
        durationMs: 5500,
        kicker: copy.contributionKicker,
        value: calendar.totalContributions,
        unit: copy.contributionUnit,
        label: copy.contributionLabel,
        comparison: `${commitRank} · ${format(copy.longestStreak, {
          days: number(longestStreak),
          stars: number(totalStars),
        })}`,
      },
      {
        id: `gh-comp-${now + 2}`,
        type: 'comparison',
        durationMs: 6000,
        kicker: copy.repoPrivacyKicker,
        title: `${copy.publicLabel} ${copy.comparisonConnector} ${copy.privateLabel}`,
        beforeLabel: copy.publicLabel,
        beforeValue: String(pubCount),
        afterLabel: copy.privateLabel,
        afterValue: String(privCount),
        deltaLabel: format(copy.privatePercent, { percent: privPct }),
        beforePercent: pubPct,
        afterPercent: privPct,
      },
      ...((user.contributionsCollection.commitContributionsByRepository ?? []).length > 0
        ? [
            {
              id: `gh-top-commit-repos-${now}`,
              type: 'top-list' as const,
              durationMs: 6500,
              kicker: locale === 'tr' ? 'EN AKTİF REPOLAR' : 'TOP COMMITTED REPOS',
              title: locale === 'tr' ? `${year} En Çok Commit Atılanlar` : `Most Committed in ${year}`,
              items: [...(user.contributionsCollection.commitContributionsByRepository ?? [])]
                .sort((a, b) => b.contributions.totalCount - a.contributions.totalCount)
                .slice(0, 5)
                .map((entry, idx) => ({
                  rank: idx + 1,
                  title: entry.repository.name.slice(0, 80),
                  metric: `${number(entry.contributions.totalCount)} commit`,
                  subtext: [
                    entry.repository.primaryLanguage?.name,
                    entry.repository.isPrivate ? 'Private' : 'Public',
                  ]
                    .filter(Boolean)
                    .join(' · '),
                })),
            },
          ]
        : []),
      ...(heatmapLevels.length >= 4
        ? [
            {
              id: `gh-heat-${now + 20}`,
              type: 'heatmap' as const,
              durationMs: 6500,
              kicker: copy.heatmapKicker,
              title: copy.heatmapTitle,
              variant: 'calendar' as const,
              columns: heatmapCols,
              rows: 7,
              levels: heatmapLevels,
              ...(peakVal > 0
                ? {
                    peakCell: {
                      index: Math.min(peakIdx, heatmapLevels.length - 1),
                      label: format(copy.heatmapPeak, { count: number(peakVal) }),
                    },
                  }
                : {}),
              legendLow: copy.low,
              legendHigh: copy.high,
            },
          ]
        : []),
      {
        id: `gh-list-${now + 3}`,
        type: 'top-list',
        durationMs: 6500,
        kicker: copy.languageDistribution,
        title: copy.mostUsedLanguages,
        items:
          topLangs.length > 0
            ? topLangs.map(([lang, count], idx) => ({
                rank: idx + 1,
                title: lang,
                metric: langResult.weighted ? `${count}%` : format(copy.repoCount, { count: number(count) }),
              }))
            : [{
                rank: 1,
                title: 'GitHub',
                metric: format(copy.repoCount, { count: number(pubCount + privCount) }),
              }],
      },
      {
        id: `gh-summary-${now + 4}`,
        type: 'summary',
        durationMs: 7500,
        kicker: copy.summaryKicker,
        title: `${displayName} · ${year}`,
        handle: `@${user.login}`,
        stats: [
          { label: copy.contributionKicker, value: number(calendar.totalContributions) },
          { label: locale === 'tr' ? 'Dilim' : 'Rank', value: commitRank },
          { label: copy.summaryLongestStreak, value: number(longestStreak) },
          { label: copy.summaryRepo, value: number(pubCount + privCount) },
          { label: copy.summaryStars, value: number(totalStars) },
        ],
        footerNote: copy.graphqlFooter,
      },
    ],
  });
}

export async function fetchGithubWrap(
  rawUsername: string,
  themeId: ThemeId,
  pat?: string,
  locale: Locale = 'tr',
  targetYear?: number
): Promise<WrapProject> {
  const copy = GITHUB_WRAP_MESSAGES[locale];
  const format = (template: string, values: Record<string, string | number>) =>
    formatGithubWrapText(template, values);
  const number = (value: number) => value.toLocaleString(locale);
  const year = resolveTargetYear(targetYear);

  const username = rawUsername.trim().replace(/^@/, '');
  if (!USERNAME_RE.test(username)) {
    throw new Error(copy.invalidUsername);
  }

  if (pat && pat.trim().length > 0) {
    const [graphqlWrap, restWrap] = await Promise.all([
      fetchGithubGraphqlWrap(username, themeId, pat.trim(), locale, year),
      fetchGithubWrap(username, themeId, undefined, locale, year).catch(() => null),
    ]);
    if (!restWrap) return graphqlWrap;
    const existingTypes = new Set(graphqlWrap.slides.map((s) => s.type));
    const extraRestSlides = restWrap.slides.filter((s) => !existingTypes.has(s.type));
    const tailIndex = graphqlWrap.slides.findIndex(
      (s) => s.type === 'persona' || s.type === 'summary'
    );
    const insertAt = tailIndex === -1 ? graphqlWrap.slides.length : tailIndex;
    const restSummary = restWrap.slides.find((s) => s.type === 'summary');
    const mainLangStat = restSummary?.type === 'summary' ? restSummary.stats[3] : undefined;
    const forksStat = restSummary?.type === 'summary' ? restSummary.stats[4] : undefined;
    const mergedSlides = [
      ...graphqlWrap.slides.slice(0, insertAt),
      ...extraRestSlides,
      ...graphqlWrap.slides.slice(insertAt),
    ].map((s) =>
      s.type === 'summary'
        ? {
            ...s,
            stats: [
              ...s.stats,
              ...(mainLangStat ? [mainLangStat] : []),
              ...(forksStat ? [forksStat] : []),
            ].slice(0, 6),
          }
        : s
    );
    return WrapProjectSchema.parse({
      ...graphqlWrap,
      slides: mergedSlides,
    });
  }

  const headers = { Accept: 'application/vnd.github+json' };
  const signal = AbortSignal.timeout(10_000);

  const [userRes, reposRes, eventsRes] = await Promise.all([
    fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers, signal }),
    fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`,
      { headers, signal }
    ),
    fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=100`,
      { headers, signal }
    ),
  ]);

  if (userRes.status === 404) {
    throw new Error(format(copy.userNotFound, { login: username }));
  }
  if (userRes.status === 403 || reposRes.status === 403) {
    throw new Error(copy.rateLimit);
  }
  if (!userRes.ok) {
    throw new Error(format(copy.apiError, { status: userRes.status }));
  }

  const user = (await userRes.json()) as GithubUser;
  const repos = reposRes.ok ? ((await reposRes.json()) as GithubRepo[]) : [];
  const events = eventsRes.ok ? ((await eventsRes.json()) as GithubEvent[]) : [];

  const totalStars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const totalForks = repos.reduce((sum, r) => sum + (r.forks_count || 0), 0);
  const originalCount = repos.filter((r) => !r.fork).length;
  const forkCount = repos.length - originalCount;
  const originalPct = repos.length > 0 ? Math.round((originalCount / repos.length) * 100) : 100;
  const forkPct = 100 - originalPct;

  const langCounts = new Map<string, number>();
  for (const r of repos) {
    if (r.language) {
      langCounts.set(r.language, (langCounts.get(r.language) ?? 0) + 1);
    }
  }
  const topLangs = [...langCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topRepos = [...repos]
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 5);

  const hourCounts = new Array<number>(24).fill(0);
  for (const ev of events) {
    const d = new Date(ev.created_at);
    if (!Number.isNaN(d.getTime())) {
      hourCounts[d.getHours()]++;
    }
  }
  let peakHour = 0;
  for (let h = 1; h < 24; h++) {
    if (hourCounts[h] > hourCounts[peakHour]) peakHour = h;
  }

  const archetype =
    totalStars >= 100
      ? copy.starMagnet
      : topLangs.length >= 4
        ? copy.polyglot
        : user.public_repos >= 20
          ? copy.openSourceMaker
          : copy.focusedArchitect;

  const now = Date.now();
  const displayName = (user.name || user.login).slice(0, 80);

  const slides: Slide[] = [
    {
      id: `gh-hero-${now}`,
      type: 'hero',
      durationMs: 5000,
      kicker: copy.publicHeroKicker,
      badge: format(copy.publicBadge, { year }),
      title: displayName,
      subtitle: (user.bio || format(copy.publicHeroSubtitle, {
        login: user.login,
        count: number(user.public_repos),
      })).slice(0, 380),
    },
    {
      id: `gh-stat-${now + 1}`,
      type: 'big-stat',
      durationMs: 5500,
      kicker: totalStars > 0 ? copy.starsKicker : copy.publicReposKicker,
      value: totalStars > 0 ? totalStars : user.public_repos,
      unit: totalStars > 0 ? copy.starsUnit : copy.reposUnit,
      label:
        totalStars > 0
          ? copy.starsLabel
          : copy.publicProjectsLabel,
      comparison: format(copy.followersAndPeak, {
        followers: number(user.followers),
        hour: String(peakHour).padStart(2, '0'),
      }),
    },
    {
      id: `gh-comp-${now + 2}`,
      type: 'comparison',
      durationMs: 6000,
      kicker: copy.repoBalanceKicker,
      title: copy.originalVsFork,
      beforeLabel: copy.originalRepo,
      beforeValue: String(originalCount),
      afterLabel: copy.fork,
      afterValue: String(forkCount),
      deltaLabel: format(copy.originalPercent, { percent: originalPct }),
      beforePercent: originalPct,
      afterPercent: forkPct,
    },
    {
      id: `gh-list-${now + 3}`,
      type: 'top-list',
      durationMs: 6500,
      kicker: topLangs.length > 0 ? copy.languageDistribution : copy.popularRepos,
      title: topLangs.length > 0 ? copy.mostUsedLanguages : copy.featuredRepos,
      items:
        topLangs.length > 0
          ? topLangs.map(([lang, count], idx) => ({
              rank: idx + 1,
              title: lang,
              metric: format(copy.repoCount, { count: number(count) }),
            }))
          : topRepos.map((repo, idx) => ({
              rank: idx + 1,
              title: repo.name.slice(0, 75),
              metric: `${number(repo.stargazers_count)} ★`,
            })),
    },
    {
      id: `gh-persona-${now + 4}`,
      type: 'persona',
      durationMs: 6000,
      kicker: copy.personaKicker,
      archetype,
      title: `@${user.login}`,
      description: format(copy.personaDescription, {
        repos: number(user.public_repos),
        stars: number(totalStars),
      }),
      traits:
        topLangs.length > 0
          ? topLangs.map(([lang]) => lang.slice(0, 36))
          : [copy.fallbackTrait, 'GitHub'],
    },
    {
      id: `gh-summary-${now + 5}`,
      type: 'summary',
      durationMs: 7500,
      kicker: copy.summaryKicker,
      title: `${displayName} · ${year}`,
      handle: `@${user.login}`,
      stats: [
        { label: copy.summaryRepo, value: number(user.public_repos) },
        { label: copy.summaryStars, value: number(totalStars) },
        { label: copy.summaryFollowers, value: number(user.followers) },
        { label: copy.summaryMainLanguage, value: topLangs[0]?.[0] ?? '-' },
        { label: 'Fork', value: number(totalForks) },
      ],
      footerNote: copy.publicApiFooter,
    },
  ];

  return WrapProjectSchema.parse({
    id: `gh-${user.login.toLowerCase().slice(0, 40)}`,
    title: format(copy.projectTitle, { login: user.login }),
    themeId,
    brandKit: {
      name: `@${user.login}`,
      logoUrl: user.avatar_url,
    },
    slides,
  });
}
