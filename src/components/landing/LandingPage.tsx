import { useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  FileUp,
  Github,
  Loader2,
  Play,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react';
import { useWrapStore } from '../../store/useWrapStore';
import { LOCALES, type Locale } from '../../i18n/translations';
import { getLandingCopy } from '../../i18n/landingCopy';
import { getSampleWraps } from '../../data/sampleWraps';
import { fetchGithubWrap } from '../../utils/githubWrap';
import { fetchNpmWrap } from '../../utils/npmWrap';
import { fetchPyPIWrap } from '../../utils/pypiWrap';
import { importFileToWrap } from '../../utils/importers';
import type { ThemeId } from '../../schema/wrap.schema';

type LaunchTab = 'github' | 'npm' | 'pypi' | 'file' | 'cli';

const FEATURED_PROFILES: Array<{ login: string; role: string; themeId: ThemeId }> = [
  { login: 'torvalds', role: 'Creator of Linux & Git', themeId: 'editorial-noir' },
  { login: 'sindresorhus', role: 'Maintainer of 1,000+ npm packages', themeId: 'spotify-2027-acid' },
  { login: 'gaearon', role: 'React & Redux co-author', themeId: 'cobalt-gold' },
];

export function LandingPage() {
  const { project, locale, setLocale, setProject, selectSample, setActiveView, setEditorOpen } =
    useWrapStore();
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
      setError(err instanceof Error ? err.message : 'Request failed');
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
      setError(err instanceof Error ? err.message : 'Import failed');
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
      setError(err instanceof Error ? err.message : 'GitHub fetch failed');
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
    <div className="relative min-h-dvh overflow-x-hidden bg-[#08080c] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-48 left-1/2 h-[520px] w-[760px] -translate-x-1/2 rounded-full bg-lime-300/10 blur-[120px]"
      />

      {/* Top Navigation */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <img src="icon.svg" alt="OneWrap" width={32} height={32} className="h-8 w-8 rounded-xl" />
          <span className="text-base font-extrabold tracking-tight text-white">OneWrap</span>
          <span className="rounded-full border border-lime-300/30 bg-lime-300/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-lime-300">
            {currentYear}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <select
            aria-label="Language"
            value={locale}
            onChange={(e) => setLocale(e.target.value as Locale)}
            className="min-h-9 rounded-lg border border-white/15 bg-white/5 px-2 text-xs font-medium text-zinc-200 outline-none focus:border-lime-300/60"
          >
            {LOCALES.map((loc) => (
              <option key={loc.id} value={loc.id} className="bg-[#0d0d14] text-white">
                {loc.label}
              </option>
            ))}
          </select>

          <a
            href="https://github.com/AtaCanYmc/one-wrap-to-rule-them-all"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="hidden min-h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-zinc-200 transition hover:bg-white/10 sm:inline-flex"
          >
            <Github className="h-3.5 w-3.5" />
            <span>GitHub</span>
          </a>

          <button
            type="button"
            data-testid="open-studio-btn"
            onClick={() => setActiveView('studio')}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-lime-300 px-3.5 text-xs font-bold text-black transition hover:bg-lime-200"
          >
            <span>{copy.openStudio}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Hero & Instant Launch */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 pt-10 pb-16 sm:px-6 sm:pt-16">
        <section className="mx-auto max-w-3xl text-center">
          <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-lime-300 uppercase">
            {copy.kicker}
          </p>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
            {copy.headlineLine1}
            <br />
            <span className="text-lime-300">{copy.headlineLine2}</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            {copy.subtitle}
          </p>

          {/* Source Tabs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-1.5">
            {(['github', 'npm', 'pypi', 'file', 'cli'] as const).map((tKey) => (
              <button
                key={tKey}
                type="button"
                onClick={() => {
                  setTab(tKey);
                  setError(null);
                }}
                className={`min-h-9 rounded-full px-3.5 text-xs font-semibold transition ${
                  tab === tKey
                    ? 'bg-lime-300 text-black'
                    : 'border border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10'
                }`}
              >
                {copy.tabs[tKey]}
              </button>
            ))}
          </div>

          {/* Launch Input Card */}
          <div className="mx-auto mt-4 max-w-xl">
            {(tab === 'github' || tab === 'npm' || tab === 'pypi') && (
              <form
                onSubmit={handleSubmit}
                className="flex flex-col gap-2 rounded-2xl border border-white/15 bg-[#101018] p-2 shadow-2xl sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2 px-3">
                  <span className="font-mono text-sm text-zinc-500">
                    {tab === 'pypi' ? 'pkg' : '@'}
                  </span>
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={copy.placeholders[tab]}
                    className="min-h-11 w-full bg-transparent text-sm text-white placeholder-zinc-500 outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  {tab === 'github' && (
                    <select
                      aria-label="Year"
                      value={year}
                      onChange={(e) => setYear(Number(e.target.value))}
                      className="min-h-11 rounded-xl border border-white/10 bg-black/40 px-3 text-xs font-semibold text-zinc-200 outline-none"
                    >
                      {[currentYear, currentYear - 1, currentYear - 2].map((y) => (
                        <option key={y} value={y} className="bg-[#0d0d14]">
                          {y}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="submit"
                    disabled={loading || !query.trim()}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-lime-300 px-5 text-xs font-bold text-black transition hover:bg-lime-200 disabled:opacity-50 sm:flex-none"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <span>{copy.cta}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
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
                className="rounded-2xl border border-dashed border-white/20 bg-[#101018] p-6 text-center"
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
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-lime-300 px-5 text-xs font-bold text-black transition hover:bg-lime-200"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
                  <span>{copy.dropTitle}</span>
                </button>
                <p className="mt-2.5 text-xs text-zinc-400">{copy.dropHint}</p>
              </div>
            )}

            {tab === 'cli' && (
              <div className="space-y-2 rounded-2xl border border-white/15 bg-[#101018] p-4 text-left">
                <p className="text-xs text-zinc-400">{copy.cliHint}</p>
                {[
                  'npx onewrap-cli --share-safe',
                  'npx skills add AtaCanYmc/one-wrap-to-rule-them-all',
                ].map((cmd) => (
                  <div
                    key={cmd}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/50 px-3 py-2.5"
                  >
                    <code className="truncate font-mono text-xs text-lime-300">
                      <Terminal className="mr-2 inline h-3.5 w-3.5 text-zinc-500" />
                      {cmd}
                    </code>
                    <button
                      type="button"
                      onClick={() => void handleCopy(cmd)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-white/10"
                    >
                      {copiedCmd === cmd ? (
                        <>
                          <Check className="h-3 w-3 text-lime-300" />
                          <span>{copy.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
          </div>

          {/* Secondary Quick Links */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-zinc-400">
            <button
              type="button"
              onClick={() => {
                if (samples[0]) selectSample(samples[0].id);
                setActiveView('studio');
              }}
              className="inline-flex items-center gap-1.5 transition hover:text-white"
            >
              <Play className="h-3.5 w-3.5 text-lime-300" />
              <span>{copy.watchDemo}</span>
            </button>
            <span className="text-zinc-700">·</span>
            <button
              type="button"
              onClick={() => {
                setEditorOpen(true);
                setActiveView('studio');
              }}
              className="inline-flex items-center gap-1.5 transition hover:text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-400" />
              <span>{copy.openEditor}</span>
            </button>
          </div>
        </section>

        {/* Featured Profiles & Samples */}
        <section className="mt-16">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-[0.16em] text-lime-300 uppercase">
                {copy.examplesKicker}
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">
                {copy.examplesTitle}
              </h2>
            </div>
            <p className="text-xs text-zinc-400">{copy.examplesSubtitle}</p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURED_PROFILES.map((prof) => (
              <button
                key={prof.login}
                type="button"
                disabled={loading}
                onClick={() => void handleFeaturedProfile(prof.login, prof.themeId)}
                className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-left transition hover:border-lime-300/40 hover:bg-white/[0.05] disabled:opacity-60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-white">@{prof.login}</span>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] text-zinc-300">
                    {copy.liveBadge}
                  </span>
                </div>
                <p className="mt-2 text-xs text-zinc-400">{prof.role}</p>
                <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-lime-300">
                  {loadingTarget === prof.login ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <>
                      <span>{copy.cta}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                    </>
                  )}
                </div>
              </button>
            ))}

            {samples.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  selectSample(sample.id);
                  setActiveView('studio');
                }}
                className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-left transition hover:border-lime-300/40 hover:bg-white/[0.05]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-bold text-white">{sample.title}</span>
                  <span className="shrink-0 rounded-full border border-lime-300/30 bg-lime-300/10 px-2.5 py-0.5 font-mono text-[10px] text-lime-300">
                    {copy.sampleBadge}
                  </span>
                </div>
                <p className="mt-2 text-xs text-zinc-400">
                  {sample.slides.length} slides · {sample.themeId}
                </p>
                <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-zinc-200 group-hover:text-lime-300">
                  <span>{copy.watchDemo}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Bento Capabilities */}
        <section className="mt-14 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {copy.bento.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"
            >
              <h3 className="text-sm font-bold text-white">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{item.desc}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/10 py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 font-mono text-xs text-zinc-500 sm:px-6">
          <span>{copy.footerNote}</span>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com/AtaCanYmc/one-wrap-to-rule-them-all"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-300"
            >
              GitHub
            </a>
            <a
              href="https://www.npmjs.com/package/onewrap-cli"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-300"
            >
              npm CLI
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
