import { WrapProjectSchema, type ThemeId, type WrapProject } from '../schema/wrap.schema';
import type { Locale, PypiMessages } from '../i18n/types';
import { loadLocaleMessages } from '../i18n/translations';

interface PyPIReleaseFile {
  upload_time_iso_8601?: string;
  packagetype?: string;
  filename?: string;
}

interface PyPIInfo {
  name: string;
  version: string;
  summary?: string;
  author?: string | null;
  license?: string | null;
  requires_python?: string | null;
  classifiers?: string[] | null;
  keywords?: string | null;
}

interface PyPIJsonResponse {
  info: PyPIInfo;
  releases: Record<string, PyPIReleaseFile[] | null>;
}

interface PyPIStatsResponse {
  data?: {
    last_day?: number;
    last_week?: number;
    last_month?: number;
  };
}

interface PackageMetrics {
  metadata: PyPIJsonResponse;
  stats: PyPIStatsResponse | null;
  releaseCount: number;
  currentYearReleaseCount: number;
  releases: Array<{ version: string; uploadedAt: string; artifacts: number }>;
  wheels: number;
  sourceDistributions: number;
  pythonVersions: string[];
}

const PACKAGE_NAME_RE = /^(?=.*[a-z0-9])[a-z0-9._-]+$/i;
const MAX_PACKAGES = 20;

function format(template: string, values: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match
  );
}

function normalizePackageName(packageName: string): string {
  return packageName.toLowerCase().replace(/[-_.]+/g, '-');
}

function parsePackageNames(rawInput: string, copy: PypiMessages): string[] {
  const rawNames = rawInput
    .split(/[,\n\r]+/)
    .map((name) => name.trim())
    .filter(Boolean);

  if (
    rawNames.length === 0 ||
    rawNames.some((name) => name.length > 200 || !PACKAGE_NAME_RE.test(name))
  ) {
    throw new Error(copy.invalidInput);
  }

  const normalized = [...new Set(rawNames.map(normalizePackageName))];
  if (normalized.length > MAX_PACKAGES) throw new Error(copy.tooManyPackages);
  return normalized;
}

async function fetchResponse(url: string): Promise<Response> {
  return fetch(url, { signal: AbortSignal.timeout(10_000) });
}

async function fetchPackageMetadata(packageName: string): Promise<PyPIJsonResponse> {
  const response = await fetchResponse(
    `https://pypi.org/pypi/${encodeURIComponent(packageName)}/json`
  );
  if (!response.ok) {
    throw Object.assign(new Error('metadata'), { status: response.status });
  }
  return (await response.json()) as PyPIJsonResponse;
}

async function fetchPackageStats(packageName: string): Promise<PyPIStatsResponse> {
  const response = await fetchResponse(
    `https://pypistats.org/api/packages/${encodeURIComponent(packageName)}/recent`
  );
  if (!response.ok) throw new Error('stats');
  return (await response.json()) as PyPIStatsResponse;
}

function buildPackageMetrics(metadata: PyPIJsonResponse, stats: PyPIStatsResponse | null): PackageMetrics {
  const currentYear = new Date().getFullYear();
  const allReleases = Object.entries(metadata.releases).flatMap(([version, releaseFiles]) => {
    const files = releaseFiles ?? [];
    const uploads = files
      .map((file) => file.upload_time_iso_8601)
      .filter((uploadTime): uploadTime is string => Boolean(uploadTime))
      .sort((a, b) => b.localeCompare(a));
    const latestUpload = uploads[0];
    return latestUpload ? [{ version, uploadedAt: latestUpload, artifacts: files.length }] : [];
  });
  const allFiles = Object.values(metadata.releases).flatMap((files) => files ?? []);
  const pythonVersions = (metadata.info.classifiers ?? [])
    .map((classifier) => classifier.match(/^Programming Language :: Python :: (3\.\d+)$/)?.[1])
    .filter((version): version is string => Boolean(version));
  const releases = [...allReleases].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));

  return {
    metadata,
    stats,
    releaseCount: allReleases.length,
    currentYearReleaseCount: allReleases.filter(
      (release) => new Date(release.uploadedAt).getUTCFullYear() === currentYear
    ).length,
    releases,
    wheels: allFiles.filter((file) => file.packagetype === 'bdist_wheel').length,
    sourceDistributions: allFiles.filter((file) => file.packagetype === 'sdist').length,
    pythonVersions: [...new Set(pythonVersions)].sort(),
  };
}

function count(value: number | undefined): number {
  return Number.isFinite(value) ? Math.max(0, value ?? 0) : 0;
}

function getKeywords(metrics: PackageMetrics[]): string[] {
  return metrics.flatMap((item) =>
    (item.metadata.info.keywords ?? '')
      .split(/[,\s]+/)
      .map((keyword) => keyword.trim())
      .filter(Boolean)
  );
}

function getArchetype(metrics: PackageMetrics[], copy: PypiMessages): string {
  const classifiers = metrics.flatMap((item) => item.metadata.info.classifiers ?? []).join(' ').toLowerCase();
  const keywords = getKeywords(metrics).join(' ').toLowerCase();
  if (/async|asyncio/.test(classifiers + keywords)) return copy.asyncSdkCrafter;
  if (/command.?line|console|cli/.test(classifiers + keywords)) return copy.cliAutomationBuilder;
  return copy.pythonPackageArchitect;
}

function buildProject(
  metrics: PackageMetrics[],
  themeId: ThemeId,
  locale: Locale,
  copy: PypiMessages
): WrapProject {
  const number = (value: number) => value.toLocaleString(locale);
  const year = new Date().getFullYear();
  const isPortfolio = metrics.length > 1;
  const packages = metrics.map((item) => item.metadata.info.name);
  const monthlyAvailable = metrics.every((item) => item.stats !== null);
  const partialStats = metrics.some((item) => item.stats !== null);
  const totalMonthlyDownloads = metrics.reduce(
    (sum, item) => sum + count(item.stats?.data?.last_month),
    0
  );
  const totalWeeklyDownloads = metrics.reduce(
    (sum, item) => sum + count(item.stats?.data?.last_week),
    0
  );
  const totalReleases = metrics.reduce((sum, item) => sum + item.releaseCount, 0);
  const thisYearReleases = metrics.reduce((sum, item) => sum + item.currentYearReleaseCount, 0);
  const previousReleases = Math.max(0, totalReleases - thisYearReleases);
  const wheelCount = metrics.reduce((sum, item) => sum + item.wheels, 0);
  const sdistCount = metrics.reduce((sum, item) => sum + item.sourceDistributions, 0);
  const allReleaseFiles = wheelCount + sdistCount;
  const wheelPercent = allReleaseFiles > 0 ? Math.round((wheelCount / allReleaseFiles) * 100) : 50;
  const primary = metrics[0];
  const primaryInfo = primary.metadata.info;
  const latestVersion = primaryInfo.version || copy.unknownVersion;
  const displayName = isPortfolio ? copy.portfolioName : primaryInfo.name;
  const author = primaryInfo.author?.trim();
  const handle = isPortfolio && author ? author.slice(0, 80) : displayName.slice(0, 80);
  const monthlyAverage = Math.round(totalMonthlyDownloads / 4.345);
  const packagesByMetric = [...metrics].sort((a, b) =>
    monthlyAvailable
      ? count(b.stats?.data?.last_month) - count(a.stats?.data?.last_month)
      : b.releaseCount - a.releaseCount
  );
  const listItems = isPortfolio
    ? packagesByMetric.slice(0, 5).map((item, index) => ({
        rank: index + 1,
        title: item.metadata.info.name.slice(0, 80),
        metric: number(monthlyAvailable ? count(item.stats?.data?.last_month) : item.releaseCount),
        subtext: `v${item.metadata.info.version} · ${item.metadata.info.license?.trim() || copy.licenseUnknown}`.slice(
          0,
          120
        ),
      }))
    : primary.releases.slice(0, 5).map((release, index) => ({
        rank: index + 1,
        title: release.version.slice(0, 80),
        metric: new Date(release.uploadedAt).toLocaleDateString(locale, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        }),
        subtext: format(copy.artifactCount, { count: release.artifacts }),
      }));
  const listFallback = [
    {
      rank: 1,
      title: primaryInfo.name.slice(0, 80),
      metric: monthlyAvailable ? number(totalMonthlyDownloads) : number(totalReleases),
      subtext: `v${latestVersion} · ${primaryInfo.license?.trim() || copy.licenseUnknown}`.slice(0, 120),
    },
  ];
  const pythonVersions = [...new Set(metrics.flatMap((item) => item.pythonVersions))];
  const licenses = [...new Set(metrics.map((item) => item.metadata.info.license?.trim()).filter(Boolean))];
  const pythonTarget = pythonVersions.slice(-3).join(', ') || primaryInfo.requires_python || copy.pythonUnknown;
  const useArtifactComparison = !monthlyAvailable && allReleaseFiles > 0;
  const comparisonLeft = monthlyAvailable
    ? totalWeeklyDownloads
    : useArtifactComparison
      ? wheelCount
      : thisYearReleases;
  const comparisonRight = monthlyAvailable
    ? monthlyAverage
    : useArtifactComparison
      ? sdistCount
      : previousReleases;
  const comparisonSum = comparisonLeft + comparisonRight;
  const leftPercent =
    comparisonSum > 0
      ? Math.round((comparisonLeft / comparisonSum) * 100)
      : monthlyAvailable
        ? 50
        : wheelPercent;
  const comparisonTitle = monthlyAvailable
    ? copy.weeklyVsAverage
    : useArtifactComparison
      ? copy.artifactDistribution
      : copy.releasesThisYear;
  const beforeLabel = monthlyAvailable
    ? copy.lastWeek
    : useArtifactComparison
      ? copy.wheels
      : copy.thisYear;
  const afterLabel = monthlyAvailable
    ? copy.weeklyAverage
    : useArtifactComparison
      ? copy.sourceDistributions
      : copy.previousYears;
  const heroSubtitle = isPortfolio
    ? format(copy.portfolioSubtitle, {
        count: metrics.length,
        version: latestVersion,
      })
    : format(copy.singleSubtitle, {
        version: latestVersion,
        license: primaryInfo.license?.trim() || copy.licenseUnknown,
      });

  const summaryStats = [
    { label: copy.packagesLabel, value: number(metrics.length) },
    { label: copy.releasesLabel, value: number(totalReleases) },
    { label: copy.pythonTargetLabel, value: pythonTarget.slice(0, 40) },
    ...(monthlyAvailable
      ? [{ label: copy.monthlyDownloadsLabel, value: number(totalMonthlyDownloads) }]
      : []),
    { label: copy.licenseLabel, value: (licenses[0] || copy.licenseUnknown).slice(0, 40) },
  ];

  return WrapProjectSchema.parse({
    id: `pypi-${packages.join('-').toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 58)}`,
    title: format(copy.projectTitle, { name: displayName }).slice(0, 120),
    themeId,
    brandKit: { name: handle.slice(0, 60) },
    slides: [
      {
        id: 'pypi-hero',
        type: 'hero',
        durationMs: 5000,
        kicker: copy.heroKicker,
        badge: `PyPI ${year}`,
        title: displayName.slice(0, 160),
        subtitle: heroSubtitle.slice(0, 400),
      },
      {
        id: 'pypi-stat',
        type: 'big-stat',
        durationMs: 5500,
        kicker: monthlyAvailable ? copy.monthlyDownloadsKicker : copy.releasesKicker,
        value: monthlyAvailable ? totalMonthlyDownloads : totalReleases,
        unit: monthlyAvailable ? copy.downloadsUnit : copy.releasesLabel,
        label: monthlyAvailable ? copy.monthlyDownloadsLabel : copy.totalReleasesLabel,
        comparison: monthlyAvailable
          ? format(copy.weeklyDownloadsNote, { count: number(totalWeeklyDownloads) })
          : format(copy.yearReleasesNote, { count: number(thisYearReleases) }),
      },
      {
        id: 'pypi-comparison',
        type: 'comparison',
        durationMs: 6000,
        kicker: copy.comparisonKicker,
        title: comparisonTitle,
        beforeLabel,
        beforeValue: number(comparisonLeft),
        afterLabel,
        afterValue: number(comparisonRight),
        deltaLabel: `${leftPercent}%`,
        beforePercent: leftPercent,
        afterPercent: 100 - leftPercent,
      },
      {
        id: 'pypi-top-list',
        type: 'top-list',
        durationMs: 6500,
        kicker: isPortfolio ? copy.portfolioListKicker : copy.releaseListKicker,
        title: isPortfolio
          ? monthlyAvailable
            ? copy.topByDownloads
            : copy.topByReleases
          : copy.latestReleases,
        items: listItems.length ? listItems : listFallback,
      },
      {
        id: 'pypi-persona',
        type: 'persona',
        durationMs: 6000,
        kicker: copy.personaKicker,
        archetype: getArchetype(metrics, copy),
        title: handle.slice(0, 160),
        description: format(copy.personaDescription, {
          packages: metrics.length,
          releases: totalReleases,
        }),
        traits: [
          ...pythonVersions.slice(-4).map((version) => `Python ${version}`),
          ...(primaryInfo.requires_python ? [primaryInfo.requires_python] : []),
          ...getKeywords(metrics).slice(0, 6),
        ]
          .filter(Boolean)
          .map((trait) => trait.slice(0, 40))
          .slice(0, 6)
          .concat(pythonVersions.length === 0 && !primaryInfo.requires_python ? [copy.pythonPackageTrait] : [])
          .slice(0, 6),
      },
      {
        id: 'pypi-summary',
        type: 'summary',
        durationMs: 7500,
        kicker: copy.summaryKicker,
        title: format(copy.summaryTitle, { name: displayName, year }).slice(0, 160),
        handle,
        stats: summaryStats.slice(0, 6),
        footerNote: monthlyAvailable
          ? copy.statsFooter
          : partialStats
            ? copy.statsUnavailableFallback
            : copy.fallbackFooter,
      },
    ],
  });
}

export async function fetchPyPIWrap(
  rawInput: string,
  themeId: ThemeId,
  locale: Locale = 'tr'
): Promise<WrapProject> {
  const copy = (await loadLocaleMessages(locale)).pypi;
  const packageNames = parsePackageNames(rawInput, copy);
  const [metadataResults, statsResults] = await Promise.all([
    Promise.allSettled(packageNames.map(fetchPackageMetadata)),
    Promise.allSettled(packageNames.map((name) => fetchPackageStats(normalizePackageName(name)))),
  ]);
  const validMetadata = metadataResults.flatMap((result) =>
    result.status === 'fulfilled' ? [result.value] : []
  );

  if (validMetadata.length === 0) {
    const allNotFound = metadataResults.every(
      (result) =>
        result.status === 'rejected' &&
        typeof result.reason === 'object' &&
        result.reason !== null &&
        'status' in result.reason &&
        result.reason.status === 404
    );
    throw new Error(allNotFound ? copy.notFound : copy.networkError);
  }

  const metrics = metadataResults.flatMap((metadataResult, index) => {
    if (metadataResult.status !== 'fulfilled') return [];
    const statsResult = statsResults[index];
    return [
      buildPackageMetrics(
        metadataResult.value,
        statsResult?.status === 'fulfilled' ? statsResult.value : null
      ),
    ];
  });

  return buildProject(metrics, themeId, locale, copy);
}
