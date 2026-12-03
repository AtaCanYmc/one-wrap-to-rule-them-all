import { WrapProjectSchema, type Slide, type ThemeId, type WrapProject } from '../schema/wrap.schema';
import { quantizeLevels } from '../engine/charts/chartGeometry';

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
  language: string | null;
  fork: boolean;
  pushed_at: string;
}

interface GithubEvent {
  created_at: string;
}

const USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

const GRAPHQL_QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    name
    bio
    avatarUrl
    followers { totalCount }
    publicRepos: repositories(privacy: PUBLIC) { totalCount }
    privateRepos: repositories(privacy: PRIVATE) { totalCount }
    repositories(first: 100, orderBy: { field: STARGAZERS, direction: DESC }) {
      nodes {
        name
        stargazerCount
        primaryLanguage { name }
      }
    }
    contributionsCollection {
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
    contributionCalendar: {
      totalContributions: number;
      weeks: Array<{
        contributionDays: Array<{ contributionCount: number }>;
      }>;
    };
  };
}

async function fetchGithubGraphqlWrap(
  username: string,
  themeId: ThemeId,
  pat: string
): Promise<WrapProject> {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${pat}`,
    },
    body: JSON.stringify({ query: GRAPHQL_QUERY, variables: { login: username } }),
    signal: AbortSignal.timeout(12_000),
  });

  if (res.status === 401 || res.status === 403) {
    throw new Error('GitHub PAT geçersiz veya yetkisi yetersiz.');
  }
  if (!res.ok) {
    throw new Error(`GitHub GraphQL hatası (${res.status}).`);
  }

  const json = (await res.json()) as { data?: { user: GraphQLUser | null }; errors?: Array<{ message: string }> };
  if (json.errors?.length) {
    throw new Error(json.errors[0].message);
  }
  const user = json.data?.user;
  if (!user) {
    throw new Error(`@${username} kullanıcısı bulunamadı.`);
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
  const langCounts = new Map<string, number>();
  for (const r of user.repositories.nodes) {
    if (r.primaryLanguage?.name) {
      langCounts.set(r.primaryLanguage.name, (langCounts.get(r.primaryLanguage.name) ?? 0) + 1);
    }
  }
  const topLangs = [...langCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const pubCount = user.publicRepos.totalCount;
  const privCount = user.privateRepos.totalCount;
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
    title: `@${user.login} GitHub Wrapped`,
    themeId,
    brandKit: { name: `@${user.login}`, logoUrl: user.avatarUrl },
    slides: [
      {
        id: `gh-hero-${now}`,
        type: 'hero',
        durationMs: 5000,
        kicker: 'GITHUB 365 GÜN',
        badge: 'GRAPHQL 2026',
        title: displayName,
        subtitle: (user.bio || `@${user.login} — ${pubCount + privCount} toplam repo.`).slice(0, 380),
      },
      {
        id: `gh-stat-${now + 1}`,
        type: 'big-stat',
        durationMs: 5500,
        kicker: '365 GÜNLÜK KATKI',
        value: calendar.totalContributions,
        unit: 'katkı',
        label: 'Son 1 yıldaki toplam GitHub katkısı',
        comparison: `En uzun seri: ${longestStreak} gün · ${totalStars.toLocaleString('tr-TR')} yıldız`,
      },
      {
        id: `gh-comp-${now + 2}`,
        type: 'comparison',
        durationMs: 6000,
        kicker: 'REPO GİZLİLİĞİ',
        title: 'Açık vs Özel Repolar',
        beforeLabel: 'Açık (Public)',
        beforeValue: String(pubCount),
        afterLabel: 'Özel (Private)',
        afterValue: String(privCount),
        deltaLabel: `%${privPct} Özel`,
        beforePercent: pubPct,
        afterPercent: privPct,
      },
      ...(heatmapLevels.length >= 4
        ? [
            {
              id: `gh-heat-${now + 20}`,
              type: 'heatmap' as const,
              durationMs: 6500,
              kicker: 'KATKI HARİTASI',
              title: '365 Günlük Aktivite',
              variant: 'calendar' as const,
              columns: heatmapCols,
              rows: 7,
              levels: heatmapLevels,
              ...(peakVal > 0
                ? { peakCell: { index: Math.min(peakIdx, heatmapLevels.length - 1), label: `Zirve: ${peakVal} katkı` } }
                : {}),
              legendLow: 'Az',
              legendHigh: 'Çok',
            },
          ]
        : []),
      {
        id: `gh-list-${now + 3}`,
        type: 'top-list',
        durationMs: 6500,
        kicker: 'DİL DAĞILIMI',
        title: 'En Çok Kullanılan Diller',
        items:
          topLangs.length > 0
            ? topLangs.map(([lang, count], idx) => ({
                rank: idx + 1,
                title: lang,
                metric: `${count} repo`,
              }))
            : [{ rank: 1, title: 'GitHub', metric: `${pubCount + privCount} repo` }],
      },
      {
        id: `gh-summary-${now + 4}`,
        type: 'summary',
        durationMs: 7500,
        kicker: 'GITHUB KARNESİ',
        title: `${displayName} · 2026`,
        handle: `@${user.login}`,
        stats: [
          { label: '365g Katkı', value: calendar.totalContributions.toLocaleString('tr-TR') },
          { label: 'En Uzun Seri', value: `${longestStreak} gün` },
          { label: 'Toplam Repo', value: String(pubCount + privCount) },
          { label: 'Yıldız', value: totalStars.toLocaleString('tr-TR') },
        ],
        footerNote: 'onewrap.app · GitHub GraphQL',
      },
    ],
  });
}

export async function fetchGithubWrap(
  rawUsername: string,
  themeId: ThemeId,
  pat?: string
): Promise<WrapProject> {
  const username = rawUsername.trim().replace(/^@/, '');
  if (!USERNAME_RE.test(username)) {
    throw new Error('Geçerli bir GitHub kullanıcı adı girin.');
  }

  if (pat && pat.trim().length > 0) {
    return fetchGithubGraphqlWrap(username, themeId, pat.trim());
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
    throw new Error(`@${username} kullanıcısı bulunamadı.`);
  }
  if (userRes.status === 403 || reposRes.status === 403) {
    throw new Error('GitHub API saatlik istek sınırına ulaşıldı. Biraz sonra tekrar deneyin.');
  }
  if (!userRes.ok) {
    throw new Error(`GitHub API hatası (${userRes.status}).`);
  }

  const user = (await userRes.json()) as GithubUser;
  const repos = reposRes.ok ? ((await reposRes.json()) as GithubRepo[]) : [];
  const events = eventsRes.ok ? ((await eventsRes.json()) as GithubEvent[]) : [];

  const totalStars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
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
      ? 'YILDIZ MIKNATISI'
      : topLangs.length >= 4
        ? 'POLİGLOT GELİŞTİRİCİ'
        : user.public_repos >= 20
          ? 'AÇIK KAYNAK ÜRETİCİSİ'
          : 'ODAKLI MİMAR';

  const now = Date.now();
  const displayName = (user.name || user.login).slice(0, 80);

  const slides: Slide[] = [
    {
      id: `gh-hero-${now}`,
      type: 'hero',
      durationMs: 5000,
      kicker: 'GITHUB ÖZETİ',
      badge: 'GITHUB 2026',
      title: displayName,
      subtitle: (user.bio || `@${user.login} — ${user.public_repos} herkese açık repo.`).slice(
        0,
        380
      ),
    },
    {
      id: `gh-stat-${now + 1}`,
      type: 'big-stat',
      durationMs: 5500,
      kicker: totalStars > 0 ? 'TOPLAM YILDIZ' : 'AÇIK REPOLAR',
      value: totalStars > 0 ? totalStars : user.public_repos,
      unit: totalStars > 0 ? 'yıldız' : 'repo',
      label:
        totalStars > 0
          ? `${repos.length} repoda toplanan toplam yıldız`
          : 'Herkese açık geliştirilen proje sayısı',
      comparison: `${user.followers.toLocaleString('tr-TR')} takipçi · En aktif saat ${String(peakHour).padStart(2, '0')}:00`,
    },
    {
      id: `gh-comp-${now + 2}`,
      type: 'comparison',
      durationMs: 6000,
      kicker: 'REPO DENGESİ',
      title: 'Özgün Projeler vs Fork',
      beforeLabel: 'Özgün Repo',
      beforeValue: String(originalCount),
      afterLabel: 'Fork',
      afterValue: String(forkCount),
      deltaLabel: `%${originalPct} Özgün`,
      beforePercent: originalPct,
      afterPercent: forkPct,
    },
    {
      id: `gh-list-${now + 3}`,
      type: 'top-list',
      durationMs: 6500,
      kicker: topLangs.length > 0 ? 'DİL DAĞILIMI' : 'EN POPÜLER REPOLAR',
      title: topLangs.length > 0 ? 'En Çok Kullanılan Diller' : 'Öne Çıkan Repolar',
      items:
        topLangs.length > 0
          ? topLangs.map(([lang, count], idx) => ({
              rank: idx + 1,
              title: lang,
              metric: `${count} repo`,
            }))
          : topRepos.map((repo, idx) => ({
              rank: idx + 1,
              title: repo.name.slice(0, 75),
              metric: `${repo.stargazers_count} ★`,
            })),
    },
    {
      id: `gh-persona-${now + 4}`,
      type: 'persona',
      durationMs: 6000,
      kicker: 'ARKETİPİN',
      archetype,
      title: `@${user.login}`,
      description: `${user.public_repos} açık repo ve ${totalStars} yıldız ile aktif açık kaynak profili.`,
      traits:
        topLangs.length > 0
          ? topLangs.map(([lang]) => lang.slice(0, 36))
          : ['Open Source', 'GitHub'],
    },
    {
      id: `gh-summary-${now + 5}`,
      type: 'summary',
      durationMs: 7500,
      kicker: 'GITHUB KARNESİ',
      title: `${displayName} · 2026`,
      handle: `@${user.login}`,
      stats: [
        { label: 'Repo', value: String(user.public_repos) },
        { label: 'Yıldız', value: totalStars.toLocaleString('tr-TR') },
        { label: 'Takipçi', value: user.followers.toLocaleString('tr-TR') },
        { label: 'Ana Dil', value: topLangs[0]?.[0] ?? '-' },
      ],
      footerNote: 'onewrap.app · GitHub Public API',
    },
  ];

  return WrapProjectSchema.parse({
    id: `gh-${user.login.toLowerCase().slice(0, 40)}`,
    title: `@${user.login} GitHub Wrapped`,
    themeId,
    brandKit: {
      name: `@${user.login}`,
      logoUrl: user.avatar_url,
    },
    slides,
  });
}
