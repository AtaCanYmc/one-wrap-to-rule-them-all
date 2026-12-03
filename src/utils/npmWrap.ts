import { WrapProjectSchema, type ThemeId, type WrapProject } from '../schema/wrap.schema';
import type { Locale, NpmMessages } from '../i18n/types';
import { loadLocaleMessages } from '../i18n/translations';

type NpmMode = 'maintainer' | 'package';

interface NpmPackage {
  name: string;
  version: string;
  description?: string;
  keywords?: string[];
  maintainers?: Array<{ username?: string }>;
}

interface NpmSearchResponse {
  total: number;
  objects: Array<{ package: NpmPackage }>;
}

interface NpmDownloadPoint {
  downloads: number;
}

interface NpmDownloadRange {
  downloads: Array<{ day: string; downloads: number }>;
}

interface DownloadResult {
  package: NpmPackage;
  downloads: number;
}

const MAINTAINER_RE = /^[a-z0-9][a-z0-9._-]{0,49}$/i;
const PACKAGE_RE = /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;

function format(template: string, values: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match
  );
}

function normalizeInput(rawInput: string, mode: NpmMode, copy: NpmMessages): string {
  const input = rawInput.trim();
  const normalized = mode === 'maintainer' ? input.replace(/^[~@]/, '') : input;
  const valid = mode === 'maintainer' ? MAINTAINER_RE.test(normalized) : PACKAGE_RE.test(normalized);
  if (!valid) throw new Error(copy.invalidInput);
  return normalized;
}

function isNetworkError(error: unknown): boolean {
  return (
    error instanceof TypeError ||
    (error instanceof DOMException && ['AbortError', 'TimeoutError'].includes(error.name))
  );
}

async function fetchResponse(url: string): Promise<Response> {
  return fetch(url, { signal: AbortSignal.timeout(10_000) });
}

async function readJson<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

function safeCount(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

function makeProject(
  input: string,
  mode: NpmMode,
  themeId: ThemeId,
  locale: Locale,
  packageCount: number,
  annualDownloads: number,
  packages: DownloadResult[],
  monthlyDownloads: number,
  dailyPeaks: NpmDownloadRange['downloads'],
  keywords: string[],
  latestVersion: string,
  copy: NpmMessages
): WrapProject {
  const number = (value: number) => value.toLocaleString(locale);
  const year = new Date().getFullYear();
  const topPackage = [...packages].sort((a, b) => b.downloads - a.downloads)[0];
  const monthlyAverage = Math.round(annualDownloads / 12);
  const momentumValues =
    mode === 'package'
      ? [monthlyDownloads, monthlyAverage]
      : [topPackage?.downloads ?? 0, Math.max(0, annualDownloads - (topPackage?.downloads ?? 0))];
  const momentumTotal = momentumValues[0] + momentumValues[1];
  const momentumPercent = momentumTotal > 0 ? Math.round((momentumValues[0] / momentumTotal) * 100) : 0;
  const momentumTitle =
    mode === 'package' ? copy.monthlyMomentumTitle : copy.maintainerMomentumTitle;
  const packageLabel = topPackage?.package.name ?? input;
  const keywordSet = new Set(keywords.map((keyword) => keyword.toLowerCase()));
  const archetype =
    annualDownloads >= 1_000_000 || packageCount >= 10
      ? copy.openSourceMaintainer
      : [...keywordSet].some((keyword) => keyword.includes('cli'))
        ? copy.cliCrafter
        : [...keywordSet].some((keyword) => /sdk|client|api/.test(keyword))
          ? copy.sdkArchitect
          : copy.packageBuilder;
  const displayName = mode === 'maintainer' ? `~${input}` : input;
  const topItems =
    mode === 'package'
      ? [...dailyPeaks]
          .sort((a, b) => safeCount(b.downloads) - safeCount(a.downloads))
          .slice(0, 5)
          .map((peak, index) => ({
            rank: index + 1,
            title: new Date(`${peak.day}T00:00:00Z`).toLocaleDateString(locale, {
              month: 'short',
              day: 'numeric',
              timeZone: 'UTC',
            }),
            metric: number(safeCount(peak.downloads)),
            subtext: copy.dailyDownloads,
          }))
      : [...packages]
          .sort((a, b) => b.downloads - a.downloads)
          .slice(0, 5)
          .map((item, index) => ({
            rank: index + 1,
            title: item.package.name.slice(0, 80),
            metric: number(item.downloads),
            subtext: item.package.version ? `v${item.package.version}` : undefined,
          }));

  return WrapProjectSchema.parse({
    id: `npm-${input.toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 54)}`,
    title: format(copy.projectTitle, { name: displayName }),
    themeId,
    brandKit: { name: displayName.slice(0, 60) },
    slides: [
      {
        id: 'npm-hero',
        type: 'hero',
        durationMs: 5000,
        kicker: copy.heroKicker,
        badge: `npm ${year}`,
        title: displayName.slice(0, 160),
        subtitle:
          mode === 'maintainer'
            ? format(copy.maintainerSubtitle, {
                count: number(packageCount),
                version: latestVersion || copy.unknownVersion,
              })
            : format(copy.packageSubtitle, {
                version: latestVersion || copy.unknownVersion,
              }),
      },
      {
        id: 'npm-downloads',
        type: 'big-stat',
        durationMs: 5500,
        kicker: copy.downloadsKicker,
        value: annualDownloads,
        unit: copy.downloadsUnit,
        label: copy.downloadsLabel,
        comparison: format(copy.annualComparison, { count: number(monthlyAverage) }),
      },
      {
        id: 'npm-momentum',
        type: 'comparison',
        durationMs: 6000,
        kicker: copy.momentumKicker,
        title: momentumTitle,
        beforeLabel: mode === 'package' ? copy.lastMonth : copy.topPackage,
        beforeValue: number(momentumValues[0]),
        afterLabel: mode === 'package' ? copy.monthlyAverage : copy.otherPackages,
        afterValue: number(momentumValues[1]),
        deltaLabel: `${momentumPercent}%`,
        beforePercent: momentumPercent,
        afterPercent: 100 - momentumPercent,
      },
      {
        id: 'npm-top-list',
        type: 'top-list',
        durationMs: 6500,
        kicker: mode === 'package' ? copy.peakDaysKicker : copy.topPackagesKicker,
        title: mode === 'package' ? copy.peakDaysTitle : copy.topPackagesTitle,
        items:
          topItems.length > 0
            ? topItems
            : [
                {
                  rank: 1,
                  title: packageLabel.slice(0, 80),
                  metric: number(annualDownloads),
                  subtext: copy.downloadsUnit,
                },
              ],
      },
      {
        id: 'npm-persona',
        type: 'persona',
        durationMs: 6000,
        kicker: copy.personaKicker,
        archetype,
        title: displayName.slice(0, 160),
        description: format(copy.personaDescription, {
          packages: number(mode === 'maintainer' ? packages.length : 1),
          downloads: number(annualDownloads),
        }),
        traits: [
          mode === 'maintainer' ? copy.maintainerTrait : copy.packageTrait,
          ...keywords.slice(0, 5).map((keyword) => keyword.slice(0, 40)),
        ].slice(0, 6),
      },
      {
        id: 'npm-summary',
        type: 'summary',
        durationMs: 7500,
        kicker: copy.summaryKicker,
        title: format(copy.summaryTitle, { name: displayName, year }),
        handle: displayName.slice(0, 80),
        stats: [
          { label: copy.packagesLabel, value: number(packageCount) },
          { label: copy.annualDownloadsLabel, value: number(annualDownloads) },
          { label: copy.topPackageLabel, value: packageLabel.slice(0, 40) },
          { label: copy.monthlyAverageLabel, value: number(monthlyAverage) },
        ],
        footerNote: copy.footer,
      },
    ],
  });
}

export async function fetchNpmWrap(
  rawInput: string,
  themeId: ThemeId,
  locale: Locale = 'tr',
  mode: NpmMode = 'maintainer'
): Promise<WrapProject> {
  const copy = (await loadLocaleMessages(locale)).npm;
  const input = normalizeInput(rawInput, mode, copy);
  const encodedInput = encodeURIComponent(input);

  try {
    if (mode === 'package') {
      const [metadataResponse, annualResponse, monthResponse] = await Promise.all([
        fetchResponse(`https://registry.npmjs.org/${encodedInput}`),
        fetchResponse(`https://api.npmjs.org/downloads/point/last-year/${encodedInput}`),
        fetchResponse(`https://api.npmjs.org/downloads/range/last-month/${encodedInput}`),
      ]);

      if ([metadataResponse, annualResponse, monthResponse].some((response) => response.status === 404)) {
        throw new Error(copy.notFound);
      }
      if ([metadataResponse, annualResponse, monthResponse].some((response) => response.status === 429)) {
        throw new Error(copy.rateLimit);
      }
      if (!metadataResponse.ok || !annualResponse.ok || !monthResponse.ok) {
        throw new Error(copy.networkError);
      }

      const [metadata, annual, month] = await Promise.all([
        readJson<NpmPackage>(metadataResponse),
        readJson<NpmDownloadPoint>(annualResponse),
        readJson<NpmDownloadRange>(monthResponse),
      ]);
      const annualDownloads = safeCount(annual.downloads);
      const monthlyDownloads = month.downloads.reduce((sum, item) => sum + safeCount(item.downloads), 0);
      const packageInfo: NpmPackage = {
        name: metadata.name,
        version: metadata.version,
        description: metadata.description,
        keywords: metadata.keywords,
      };
      return makeProject(
        input,
        mode,
        themeId,
        locale,
        1,
        annualDownloads,
        [{ package: packageInfo, downloads: annualDownloads }],
        monthlyDownloads,
        month.downloads,
        metadata.keywords ?? [],
        metadata.version,
        copy
      );
    }

    const searchResponse = await fetchResponse(
      `https://registry.npmjs.org/-/v1/search?text=maintainer:${encodeURIComponent(input)}&size=100`
    );
    if (searchResponse.status === 429) throw new Error(copy.rateLimit);
    if (searchResponse.status === 404) throw new Error(copy.notFound);
    if (!searchResponse.ok) throw new Error(copy.networkError);

    const search = await readJson<NpmSearchResponse>(searchResponse);
    const packages = search.objects
      .map(({ package: packageInfo }) => packageInfo)
      .filter((packageInfo) =>
        packageInfo.maintainers?.some((maintainer) => maintainer.username?.toLowerCase() === input.toLowerCase())
      );
    if (packages.length === 0) throw new Error(copy.emptyResults);

    const packageCount = Math.max(packages.length, safeCount(search.total));
    const topPackages = packages.slice(0, 20);
    const settledDownloads = await Promise.allSettled(
      topPackages.map(async (packageInfo): Promise<DownloadResult> => {
        const response = await fetchResponse(
          `https://api.npmjs.org/downloads/point/last-year/${encodeURIComponent(packageInfo.name)}`
        );
        if (response.status === 429) throw new Error(copy.rateLimit);
        if (response.status === 404) throw new Error(copy.notFound);
        if (!response.ok) throw new Error(copy.networkError);
        const downloads = await readJson<NpmDownloadPoint>(response);
        return { package: packageInfo, downloads: safeCount(downloads.downloads) };
      })
    );
    const rateLimited = settledDownloads.some(
      (result) => result.status === 'rejected' && result.reason instanceof Error && result.reason.message === copy.rateLimit
    );
    if (rateLimited) throw new Error(copy.rateLimit);

    const downloadResults = settledDownloads.flatMap((result) =>
      result.status === 'fulfilled' ? [result.value] : []
    );
    if (downloadResults.length === 0) {
      const networkFailure = settledDownloads.some(
        (result) =>
          result.status === 'rejected' &&
          (isNetworkError(result.reason) ||
            (result.reason instanceof Error && result.reason.message === copy.networkError))
      );
      throw new Error(networkFailure ? copy.networkError : copy.emptyResults);
    }

    const annualDownloads = downloadResults.reduce((sum, item) => sum + item.downloads, 0);
    const keywords = [...new Set(packages.flatMap((packageInfo) => packageInfo.keywords ?? []))];
    return makeProject(
      input,
      mode,
      themeId,
      locale,
      packageCount,
      annualDownloads,
      downloadResults,
      0,
      [],
      keywords,
      packages[0]?.version ?? '',
      copy
    );
  } catch (error) {
    if (error instanceof Error && error.message === copy.networkError) throw error;
    if (
      error instanceof Error &&
      [copy.notFound, copy.rateLimit, copy.emptyResults, copy.invalidInput].includes(error.message)
    ) {
      throw error;
    }
    if (isNetworkError(error)) throw new Error(copy.networkError);
    throw error;
  }
}
