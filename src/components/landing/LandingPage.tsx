import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  FileUp,
  Loader2,
  Moon,
  Sun,
} from 'lucide-react';
import { useWrapStore } from '../../store/useWrapStore';
import { LOCALES, type Locale } from '../../i18n/translations';
import { getLandingCopy, type SceneId } from '../../i18n/landingCopy';
import { getSampleWraps } from '../../data/sampleWraps';
import { fetchGithubWrap } from '../../utils/githubWrap';
import { fetchNpmWrap } from '../../utils/npmWrap';
import { fetchPyPIWrap } from '../../utils/pypiWrap';
import { importFileToWrap } from '../../utils/importers';
import { THEMES } from '../../schema/themes';
import type { ThemeId } from '../../schema/wrap.schema';

type LaunchTab = 'github' | 'npm' | 'pypi' | 'file' | 'cli';

const REPO_URL = 'https://github.com/AtaCanYmc/one-wrap-to-rule-them-all';

const SCENE_ORDER: SceneId[] = [
  'hero',
  'big-stat',
  'heatmap',
  'comparison',
  'top-list',
  'sparkline',
  'quiz',
  'persona',
  'summary',
];

const FEATURED_PROFILES = [
  { login: 'torvalds', themeId: 'editorial-noir' },
  { login: 'sindresorhus', themeId: 'spotify-2027-acid' },
  { login: 'gaearon', themeId: 'cobalt-gold' },
] as const satisfies ReadonlyArray<{ login: string; themeId: ThemeId }>;

const CLI_COMMANDS = [
  'npx onewrap-cli --share-safe',
  'npx skills add AtaCanYmc/one-wrap-to-rule-them-all',
];

const previewSrc = (id: SceneId) => `previews/slide-${id}.webp`;

/** 9:16 swatch in the theme the story opens with. */
function ThemeSwatch({ themeId }: { themeId: ThemeId }) {
  const { bgBase, meshColors, accent } = THEMES[themeId];
  return (
    <span
      aria-hidden="true"
      className="flex h-14 w-8 shrink-0 items-end rounded-md p-1"
      style={{
        backgroundColor: bgBase,
        backgroundImage: `radial-gradient(circle at 20% 15%, ${meshColors[0]}99, transparent 60%), radial-gradient(circle at 90% 65%, ${meshColors[1]}80, transparent 60%)`,
      }}
    >
      <span className="h-0.5 w-full rounded-full" style={{ backgroundColor: accent }} />
    </span>
  );
}

export function LandingPage() {
  const {
    project,
    locale,
    colorMode,
    setLocale,
    toggleColorMode,
    setProject,
    selectSample,
    setActiveView,
    setEditorOpen,
  } = useWrapStore();
  const copy = getLandingCopy(locale);
  const currentYear = new Date().getFullYear();

  const [tab, setTab] = useState<LaunchTab>('github');
  const [query, setQuery] = useState('');
  const [year, setYear] = useState(currentYear);
  const [loading, setLoading] = useState(false);
  const [loadingTarget, setLoadingTarget] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const samples = getSampleWraps(locale).slice(0, 3);

  const openSample = (id = samples[0]?.id) => {
    if (id) selectSample(id);
    setActiveView('studio');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || !query.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const wrap =
        tab === 'github'
          ? await fetchGithubWrap(query, project.themeId, undefined, locale, year)
          : tab === 'npm'
            ? await fetchNpmWrap(query, project.themeId, locale, 'maintainer')
            : await fetchPyPIWrap(query, project.themeId, locale);
      setProject(wrap);
      setActiveView('studio');
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.requestError);
    } finally {
      setLoading(false);
    }
  };

  const handleFile = async (file: File) => {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const wrap = await importFileToWrap(file, project.themeId, locale);
      setProject(wrap);
      setActiveView('studio');
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.importError);
    } finally {
      setLoading(false);
    }
  };

  const handleFeaturedProfile = async (login: string, themeId: ThemeId) => {
    if (loading) return;
    setLoading(true);
    setLoadingTarget(login);
    setError(null);
    try {
      const wrap = await fetchGithubWrap(login, themeId, undefined, locale, currentYear);
      setProject(wrap);
      setActiveView('studio');
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.requestError);
    } finally {
      setLoading(false);
      setLoadingTarget(null);
    }
  };

  const handleCopy = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      setTimeout(() => setCopiedCmd(null), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div className="landing min-h-dvh bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <img src="icon.svg" alt="OneWrap" width={32} height={32} className="h-8 w-8 shrink-0 rounded-lg" />
          <span aria-hidden="true" className="hidden text-base font-bold tracking-tight min-[400px]:inline">OneWrap</span>
        </div>

        <nav aria-label="OneWrap" className="hidden items-center gap-6 text-sm text-[var(--text-muted)] md:flex">
          {(['scenes', 'sources', 'exports', 'faq'] as const).map((id) => (
            <a key={id} href={`#${id}`} className="transition-colors hover:text-[var(--text-primary)]">
              {copy.nav[id]}
            </a>
          ))}
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-[var(--text-primary)]"
          >
            GitHub
          </a>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            data-testid="color-mode-toggle"
            aria-label={colorMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={toggleColorMode}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
          >
            {colorMode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <select
            aria-label="Language"
            value={locale}
            onChange={(e) => setLocale(e.target.value as Locale)}
            className="ui-select min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] pl-2.5 text-base font-medium sm:text-sm"
          >
            {LOCALES.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            data-testid="open-studio-btn"
            onClick={() => setActiveView('studio')}
            className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3.5 text-sm font-semibold transition-colors hover:border-[var(--accent-text)]"
          >
            {copy.openStudio}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-8 pb-20 sm:px-6 sm:pt-14">
        <section className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div className="min-w-0">
            <h1 className="text-[clamp(2.6rem,6.4vw,5rem)] font-extrabold leading-[0.98] tracking-[-0.035em]">
              {copy.headlineLine1}
              <br />
              <span className="text-[var(--accent-text)]">{copy.headlineLine2}</span>
            </h1>
            <p className="mt-5 max-w-[34rem] text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
              {copy.subtitle}
            </p>

            <div role="group" aria-label={copy.tabsLabel} className="mt-8 flex flex-wrap gap-x-1 gap-y-1">
              {(['github', 'npm', 'pypi', 'file', 'cli'] as const).map((tKey) => (
                <button
                  key={tKey}
                  type="button"
                  aria-pressed={tab === tKey}
                  onClick={() => {
                    setTab(tKey);
                    setError(null);
                  }}
                  className={`min-h-11 whitespace-nowrap rounded-lg px-3.5 text-sm font-semibold transition-colors ${
                    tab === tKey
                      ? 'bg-[var(--text-primary)] text-[var(--surface-canvas)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {copy.tabs[tKey]}
                </button>
              ))}
            </div>

            <div className="mt-2 max-w-xl">
              {(tab === 'github' || tab === 'npm' || tab === 'pypi') && (
                <form
                  onSubmit={handleSubmit}
                  className="flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-2 focus-within:border-[var(--accent-text)] sm:flex-row sm:items-center"
                >
                  <input
                    type="text"
                    aria-label={copy.tabs[tab]}
                    aria-invalid={Boolean(error)}
                    autoCapitalize="none"
                    autoComplete="off"
                    spellCheck={false}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={copy.placeholders[tab]}
                    className="min-h-11 w-full min-w-0 flex-1 bg-transparent px-3 text-base placeholder-[var(--text-muted)] outline-none"
                  />
                  <div className="flex items-center gap-2">
                    {tab === 'github' && (
                      <select
                        aria-label={copy.yearLabel}
                        value={year}
                        onChange={(e) => setYear(Number(e.target.value))}
                        className="ui-select min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] pl-3 text-base font-medium sm:text-sm"
                      >
                        {[currentYear, currentYear - 1, currentYear - 2].map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="submit"
                      disabled={loading || !query.trim()}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#c4ff3d] px-6 text-sm font-bold text-[#111116] transition-colors hover:bg-[#d3ff70] disabled:cursor-not-allowed sm:flex-none"
                    >
                      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                      {loading ? copy.loading : copy.cta}
                    </button>
                  </div>
                </form>
              )}

              {tab === 'file' && (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files[0];
                    if (file) void handleFile(file);
                  }}
                  className="rounded-xl border border-dashed border-[var(--text-muted)] bg-[var(--surface-panel)] p-6 text-center"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.json,.zip,.csv,.xml"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleFile(file);
                    }}
                  />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg bg-[#c4ff3d] px-5 text-sm font-bold text-[#111116] transition-colors hover:bg-[#d3ff70]"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
                    {loading ? copy.loading : copy.dropTitle}
                  </button>
                  <p className="mt-3 text-sm text-[var(--text-muted)]">{copy.dropHint}</p>
                </div>
              )}

              {tab === 'cli' && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
                  <p className="text-sm text-[var(--text-muted)]">{copy.cliHint}</p>
                  {CLI_COMMANDS.map((cmd) => (
                    <div key={cmd} className="mt-2 flex items-center justify-between gap-3">
                      <code className="min-w-0 overflow-x-auto whitespace-nowrap font-mono text-sm">{cmd}</code>
                      <button
                        type="button"
                        onClick={() => void handleCopy(cmd)}
                        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                      >
                        {copiedCmd === cmd ? (
                          <Check className="h-4 w-4 text-[var(--accent-text)]" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                        {copiedCmd === cmd ? copy.copied : copy.copy}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {error && (
                <p role="alert" className="mt-3 text-sm text-[var(--danger-text)]">
                  {error}
                </p>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-6 text-sm font-medium text-[var(--text-muted)]">
              <button
                type="button"
                onClick={() => openSample()}
                className="min-h-11 underline decoration-[var(--border-subtle)] underline-offset-4 transition-colors hover:text-[var(--text-primary)]"
              >
                {copy.watchDemo}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditorOpen(true);
                  setActiveView('studio');
                }}
                className="min-h-11 underline decoration-[var(--border-subtle)] underline-offset-4 transition-colors hover:text-[var(--text-primary)]"
              >
                {copy.openEditor}
              </button>
            </div>
          </div>

          <button
            type="button"
            aria-label={copy.watchDemo}
            onClick={() => openSample()}
            className="group relative mx-auto block aspect-[21/20] w-full max-w-[460px]"
          >
            {(
              [
                ['heatmap', 'left-0 top-[14%] w-[41%] -rotate-6 group-hover:-rotate-8'],
                ['persona', 'right-0 top-[14%] w-[41%] rotate-6 group-hover:rotate-8'],
                ['hero', 'left-1/2 top-0 z-10 w-[51%] -translate-x-1/2'],
              ] as const
            ).map(([id, position]) => (
              <img
                key={id}
                src={previewSrc(id)}
                alt=""
                width={540}
                height={960}
                fetchPriority={id === 'hero' ? 'high' : undefined}
                className={`absolute h-auto rounded-2xl border border-white/20 transition-transform duration-300 ${position}`}
              />
            ))}
          </button>
        </section>

        <section className="mt-24">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{copy.examplesTitle}</h2>
          <p className="mt-2 text-[var(--text-muted)]">{copy.examplesSubtitle}</p>

          <div className="mt-8 grid grid-cols-1 gap-x-12 gap-y-10 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-muted)]">{copy.profilesTitle}</h3>
              <ul className="mt-2 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                {FEATURED_PROFILES.map((prof) => (
                  <li key={prof.login}>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void handleFeaturedProfile(prof.login, prof.themeId)}
                      className="group flex w-full items-center gap-4 py-3 text-left disabled:opacity-60"
                    >
                      <ThemeSwatch themeId={prof.themeId} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold group-hover:text-[var(--accent-text)]">
                          @{prof.login}
                        </span>
                        <span className="block truncate text-sm text-[var(--text-muted)]">
                          {copy.profileRoles[prof.login]}
                        </span>
                      </span>
                      {loadingTarget === prof.login && <Loader2 className="h-4 w-4 animate-spin" />}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[var(--text-muted)]">{copy.samplesTitle}</h3>
              <ul className="mt-2 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                {samples.map((sample) => (
                  <li key={sample.id}>
                    <button
                      type="button"
                      onClick={() => openSample(sample.id)}
                      className="group flex w-full items-center gap-4 py-3 text-left"
                    >
                      <ThemeSwatch themeId={sample.themeId} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold group-hover:text-[var(--accent-text)]">
                          {sample.title}
                        </span>
                        <span className="block truncate text-sm text-[var(--text-muted)]">
                          {sample.slides.length} {copy.slideCount}, {THEMES[sample.themeId].name}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="scenes" className="mt-24">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{copy.scenesTitle}</h2>
          <p className="mt-2 text-[var(--text-muted)]">{copy.scenesSubtitle}</p>

          <ul
            tabIndex={0}
            aria-label={copy.scenesTitle}
            className="-mx-4 mt-8 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:scroll-px-0 sm:px-0 lg:grid lg:grid-cols-9 lg:overflow-visible"
          >
            {SCENE_ORDER.map((id) => (
              <li key={id} className="w-40 shrink-0 snap-start lg:w-auto">
                <img
                  src={previewSrc(id)}
                  alt=""
                  width={540}
                  height={960}
                  loading="lazy"
                  className="h-auto w-full rounded-xl border border-[var(--border-subtle)]"
                />
                <h3 className="mt-3 text-sm font-semibold">{copy.scenes[id].name}</h3>
                <p className="mt-0.5 text-sm leading-snug text-[var(--text-muted)]">{copy.scenes[id].use}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="sources" className="mt-24">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{copy.sourcesTitle}</h2>
          <p className="mt-2 max-w-[65ch] text-[var(--text-muted)]">{copy.sourcesSubtitle}</p>

          <table className="mt-8 block w-full text-left md:table">
            <thead className="sr-only md:not-sr-only md:table-header-group">
              <tr className="text-sm text-[var(--text-muted)]">
                <th scope="col" className="pb-3 font-medium">{copy.sourceColumns.source}</th>
                <th scope="col" className="pb-3 font-medium">{copy.sourceColumns.input}</th>
                <th scope="col" className="pb-3 font-medium">{copy.sourceColumns.path}</th>
              </tr>
            </thead>
            <tbody className="block md:table-row-group">
              {copy.sources.map((row) => (
                <tr key={row.name} className="block border-t border-[var(--border-subtle)] py-3 md:table-row">
                  <th scope="row" className="block font-semibold md:table-cell md:py-3.5 md:pr-6">{row.name}</th>
                  <td className="block text-[var(--text-muted)] md:table-cell md:pr-6">{row.input}</td>
                  <td className="block md:table-cell">{row.path}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section id="exports" className="mt-24 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{copy.exportsTitle}</h2>
            <p className="mt-3 max-w-[42ch] text-[var(--text-muted)]">{copy.exportsSubtitle}</p>
          </div>
          <dl className="space-y-5">
            {copy.exports.map((item) => (
              <div key={item.name} className="grid gap-x-6 sm:grid-cols-[9rem_minmax(0,1fr)]">
                <dt className="font-semibold">{item.name}</dt>
                <dd className="text-[var(--text-muted)]">{item.detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="faq" className="mt-24 max-w-3xl">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{copy.faqTitle}</h2>
          <dl className="mt-8 space-y-8">
            {copy.faq.map((item) => (
              <div key={item.question}>
                <dt className="text-lg font-semibold">{item.question}</dt>
                <dd className="mt-1.5 leading-relaxed text-[var(--text-muted)]">{item.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 text-sm text-[var(--text-muted)] sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p>{copy.footerNote}</p>
            <div className="mt-2 flex flex-wrap gap-x-5">
              {[
                ['GitHub', REPO_URL],
                [copy.footerLinks.docs, `${REPO_URL}/blob/main/docs/README.md`],
                ['npm', 'https://www.npmjs.com/package/onewrap-cli'],
                [copy.footerLinks.changelog, `${REPO_URL}/blob/main/CHANGELOG.md`],
                [copy.footerLinks.security, `${REPO_URL}/blob/main/SECURITY.md`],
                [copy.footerLinks.license, `${REPO_URL}/blob/main/LICENSE`],
              ].map(([label, href]) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center transition-colors hover:text-[var(--text-primary)]"
                >
                  {label}
                </a>
              ))}
            </div>
          </div>
          <a
            href="https://www.producthunt.com/products/onewrap?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-onewrap"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0"
          >
            <img
              alt="OneWrap on Product Hunt"
              width={250}
              height={54}
              loading="lazy"
              src={`https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1346262&theme=${colorMode === 'light' ? 'light' : 'dark'}&t=1796574569845`}
              className="h-[54px] w-[250px]"
            />
          </a>
        </div>
      </footer>
    </div>
  );
}
