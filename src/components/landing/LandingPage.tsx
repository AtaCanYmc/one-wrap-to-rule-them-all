import { useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  FileUp,
  Github,
  Loader2,
  Moon,
  Play,
  SlidersHorizontal,
  Sun,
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

const SLIDE_PREVIEWS = [
  { id: 'hero', num: '01', label: 'Hero', src: 'previews/slide-hero.png' },
  { id: 'quiz', num: '02', label: 'Quiz', src: 'previews/slide-quiz.png' },
  { id: 'big-stat', num: '03', label: 'Big Stat', src: 'previews/slide-big-stat.png' },
  { id: 'heatmap', num: '04', label: '7×24 Heatmap', src: 'previews/slide-heatmap.png' },
  { id: 'comparison', num: '05', label: 'Comparison', src: 'previews/slide-comparison.png' },
  { id: 'top-list', num: '06', label: 'Top List', src: 'previews/slide-top-list.png' },
  { id: 'persona', num: '07', label: 'Persona', src: 'previews/slide-persona.png' },
  { id: 'summary', num: '08', label: 'Summary', src: 'previews/slide-summary.png' },
] as const;

const FEATURED_PROFILES: Array<{
  login: string;
  role: string;
  themeId: ThemeId;
  thumb: string;
}> = [
  {
    login: 'torvalds',
    role: 'Creator of Linux & Git',
    themeId: 'editorial-noir',
    thumb: 'previews/slide-big-stat.png',
  },
  {
    login: 'sindresorhus',
    role: 'Maintainer of 1,000+ npm packages',
    themeId: 'spotify-2027-acid',
    thumb: 'previews/slide-persona.png',
  },
  {
    login: 'gaearon',
    role: 'React & Redux co-author',
    themeId: 'cobalt-gold',
    thumb: 'previews/slide-heatmap.png',
  },
];

const SAMPLE_THUMBS = [
  'previews/slide-hero.png',
  'previews/slide-quiz.png',
  'previews/slide-summary.png',
];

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
  const [activePreviewIdx, setActivePreviewIdx] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const samples = getSampleWraps(locale).slice(0, 3);
  const prevIdx = (activePreviewIdx - 1 + SLIDE_PREVIEWS.length) % SLIDE_PREVIEWS.length;
  const nextIdx = (activePreviewIdx + 1) % SLIDE_PREVIEWS.length;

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
    <div className="min-h-dvh bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      {/* Top Navigation */}
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <img src="icon.svg" alt="OneWrap" width={32} height={32} className="h-8 w-8 shrink-0 rounded-xl" />
          <span className="whitespace-nowrap text-base font-extrabold tracking-tight text-[var(--text-primary)]">
            OneWrap
          </span>
          <span className="hidden rounded-md border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-text)] sm:inline-block">
            {currentYear}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            data-testid="color-mode-toggle"
            aria-label={colorMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={toggleColorMode}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] text-[var(--text-primary)] transition hover:opacity-80"
          >
            {colorMode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <select
            aria-label="Language"
            value={locale}
            onChange={(e) => setLocale(e.target.value as Locale)}
            className="ui-select min-h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] pl-2.5 text-base font-medium text-[var(--text-primary)] outline-none focus:border-lime-400 sm:text-xs"
          >
            {LOCALES.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.label}
              </option>
            ))}
          </select>

          <a
            href="https://github.com/AtaCanYmc/one-wrap-to-rule-them-all"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="hidden min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3 text-xs font-medium text-[var(--text-primary)] transition hover:opacity-80 sm:inline-flex"
          >
            <Github className="h-3.5 w-3.5" />
            <span>GitHub</span>
          </a>

          <button
            type="button"
            data-testid="open-studio-btn"
            onClick={() => setActiveView('studio')}
            className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#c4ff3d] px-3.5 text-xs font-bold text-black transition hover:bg-lime-200"
          >
            <span>{copy.openStudio}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-16 sm:px-6 sm:pt-12">
        {/* Asymmetric Hero: Launch Bar (Left) + Interactive 9:16 Slide Fan (Right) */}
        <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-12">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-[var(--accent-text)] uppercase">
              {copy.kicker}
            </p>
            <h1 className="mt-3 text-[clamp(2.25rem,5.2vw,4.1rem)] font-extrabold leading-[1.03] tracking-tight text-[var(--text-primary)]">
              {copy.headlineLine1}
              <br />
              <span className="text-[var(--accent-text)]">{copy.headlineLine2}</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
              {copy.subtitle}
            </p>

            {/* Source Tabs */}
            <div className="mt-7 flex flex-wrap items-center gap-1.5">
              {(['github', 'npm', 'pypi', 'file', 'cli'] as const).map((tKey) => (
                <button
                  key={tKey}
                  type="button"
                  onClick={() => {
                    setTab(tKey);
                    setError(null);
                  }}
                  className={`min-h-9 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition ${
                    tab === tKey
                      ? 'bg-[#c4ff3d] text-black'
                      : 'border border-[var(--border-subtle)] bg-[var(--surface-panel)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {copy.tabs[tKey]}
                </button>
              ))}
            </div>

            {/* Launch Input */}
            <div className="mt-3 max-w-xl">
              {(tab === 'github' || tab === 'npm' || tab === 'pypi') && (
                <form
                  onSubmit={handleSubmit}
                  className="flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-2 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2 px-2.5">
                    <span className="font-mono text-sm text-[var(--text-muted)]">
                      {tab === 'pypi' ? 'pkg' : '@'}
                    </span>
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={copy.placeholders[tab]}
                      className="min-h-11 w-full bg-transparent text-base text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none sm:text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    {tab === 'github' && (
                      <select
                        aria-label="Year"
                        value={year}
                        onChange={(e) => setYear(Number(e.target.value))}
                        className="ui-select min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] pl-3 text-base font-semibold text-[var(--text-primary)] outline-none sm:text-xs"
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
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-lime-300 px-5 text-xs font-bold text-black transition hover:bg-lime-200 disabled:opacity-50 sm:flex-none"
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
                  className="rounded-xl border border-dashed border-white/20 bg-[#101018] p-5 text-center"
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
                    className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg bg-lime-300 px-5 text-xs font-bold text-black transition hover:bg-lime-200"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
                    <span>{copy.dropTitle}</span>
                  </button>
                  <p className="mt-2 text-xs text-zinc-400">{copy.dropHint}</p>
                </div>
              )}

              {tab === 'cli' && (
                <div className="space-y-2 rounded-xl border border-white/15 bg-[#101018] p-3.5 text-left">
                  <p className="text-xs text-zinc-400">{copy.cliHint}</p>
                  {[
                    'npx onewrap-cli --share-safe',
                    'npx skills add AtaCanYmc/one-wrap-to-rule-them-all',
                  ].map((cmd) => (
                    <div
                      key={cmd}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/50 px-3 py-2"
                    >
                      <code className="truncate font-mono text-xs text-lime-300">
                        <Terminal className="mr-2 inline h-3.5 w-3.5 text-zinc-500" />
                        {cmd}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleCopy(cmd)}
                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-white/10"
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
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium text-zinc-400">
              <button
                type="button"
                onClick={() => {
                  if (samples[0]) selectSample(samples[0].id);
                  setActiveView('studio');
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap transition hover:text-white"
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
                className="inline-flex items-center gap-1.5 whitespace-nowrap transition hover:text-white"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-400" />
                <span>{copy.openEditor}</span>
              </button>
            </div>

            <div className="mt-5">
              <a
                href="https://www.producthunt.com/products/onewrap?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-onewrap"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block max-w-full"
              >
                <img
                  alt="OneWrap - Turn GitHub, WhatsApp & AI logs into 9:16 MP4s in browser | Product Hunt"
                  width={250}
                  height={54}
                  src={`https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1346262&theme=${colorMode === 'light' ? 'light' : 'dark'}&t=1796574569845`}
                  className="h-auto max-w-full"
                />
              </a>
            </div>
          </div>

          {/* Right: Real 9:16 Slide Visual Fan */}
          <div className="flex flex-col items-center">
            <div className="relative flex h-[340px] w-full max-w-[420px] items-center justify-center sm:h-[400px]">
              <figure
                onClick={() => setActivePreviewIdx(prevIdx)}
                className="absolute left-2 w-40 cursor-pointer overflow-hidden rounded-2xl border border-white/15 bg-[#101018] opacity-75 transition hover:opacity-100 sm:left-4 sm:w-44"
                style={{ transform: 'rotate(-7deg) translateY(10px)' }}
              >
                <img
                  src={SLIDE_PREVIEWS[prevIdx].src}
                  alt={SLIDE_PREVIEWS[prevIdx].label}
                  className="aspect-[9/16] w-full object-cover"
                />
              </figure>

              <figure
                onClick={() => setActivePreviewIdx(nextIdx)}
                className="absolute right-2 w-40 cursor-pointer overflow-hidden rounded-2xl border border-white/15 bg-[#101018] opacity-75 transition hover:opacity-100 sm:right-4 sm:w-44"
                style={{ transform: 'rotate(7deg) translateY(10px)' }}
              >
                <img
                  src={SLIDE_PREVIEWS[nextIdx].src}
                  alt={SLIDE_PREVIEWS[nextIdx].label}
                  className="aspect-[9/16] w-full object-cover"
                />
              </figure>

              <figure
                onClick={() => {
                  if (samples[0]) selectSample(samples[0].id);
                  setActiveView('studio');
                }}
                className="relative z-10 w-48 cursor-pointer overflow-hidden rounded-2xl border border-lime-300/60 bg-[#101018] shadow-[0_24px_70px_rgba(0,0,0,0.85)] transition hover:scale-[1.02] sm:w-52"
              >
                <img
                  src={SLIDE_PREVIEWS[activePreviewIdx].src}
                  alt={SLIDE_PREVIEWS[activePreviewIdx].label}
                  className="aspect-[9/16] w-full object-cover"
                />
              </figure>
            </div>

            {/* Compact Slide Switcher */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              {SLIDE_PREVIEWS.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActivePreviewIdx(idx)}
                  className={`rounded-md px-2 py-1 font-mono text-[11px] font-semibold transition ${
                    idx === activePreviewIdx
                      ? 'bg-lime-300 text-black'
                      : 'border border-white/10 bg-[#101018] text-zinc-400 hover:text-white'
                  }`}
                >
                  {slide.num}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Featured Profiles & Sample Stories */}
        <section className="mt-16">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[var(--accent-text)] uppercase">
                {copy.examplesKicker}
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                {copy.examplesTitle}
              </h2>
            </div>
            <p className="text-xs text-[var(--text-muted)]">{copy.examplesSubtitle}</p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURED_PROFILES.map((prof) => (
              <button
                key={prof.login}
                type="button"
                disabled={loading}
                onClick={() => void handleFeaturedProfile(prof.login, prof.themeId)}
                className="group flex items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3.5 text-left transition hover:border-lime-400 disabled:opacity-60"
              >
                <img
                  src={prof.thumb}
                  alt={prof.login}
                  className="aspect-[9/16] w-16 shrink-0 rounded-lg border border-[var(--border-subtle)] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <span className="inline-block rounded-md border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                    {copy.liveBadge}
                  </span>
                  <div className="mt-1.5 truncate font-mono text-sm font-bold text-[var(--text-primary)]">
                    @{prof.login}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">{prof.role}</p>
                  <div className="mt-2.5 flex items-center gap-1 text-xs font-semibold text-[var(--accent-text)]">
                    {loadingTarget === prof.login ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <>
                        <span>{copy.cta}</span>
                        <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                      </>
                    )}
                  </div>
                </div>
              </button>
            ))}

            {samples.map((sample, idx) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  selectSample(sample.id);
                  setActiveView('studio');
                }}
                className="group flex items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3.5 text-left transition hover:border-lime-400"
              >
                <img
                  src={SAMPLE_THUMBS[idx % SAMPLE_THUMBS.length]}
                  alt={sample.title}
                  className="aspect-[9/16] w-16 shrink-0 rounded-lg border border-[var(--border-subtle)] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <span className="inline-block rounded-md border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--accent-text)]">
                    {copy.sampleBadge}
                  </span>
                  <div className="mt-1.5 truncate text-sm font-bold text-[var(--text-primary)]">
                    {sample.title}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                    {sample.slides.length} slides · {sample.themeId}
                  </p>
                  <div className="mt-2.5 flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-text)]">
                    <span>{copy.watchDemo}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* 8-Slide Horizontal Filmstrip */}
        <section className="mt-16">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[var(--accent-text)] uppercase">
                {copy.galleryKicker}
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                {copy.galleryTitle}
              </h2>
            </div>
            <p className="text-xs text-[var(--text-muted)]">{copy.gallerySubtitle}</p>
          </div>

          <div className="mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
            {SLIDE_PREVIEWS.map((slide) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => {
                  if (samples[0]) selectSample(samples[0].id);
                  setActiveView('studio');
                }}
                className="group w-36 shrink-0 snap-start text-left sm:w-40"
              >
                <figure className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] transition group-hover:border-lime-400">
                  <img
                    src={slide.src}
                    alt={slide.label}
                    className="aspect-[9/16] w-full object-cover"
                  />
                </figure>
                <div className="mt-2 flex items-center gap-2 font-mono text-[11px] text-[var(--text-muted)] group-hover:text-[var(--text-primary)]">
                  <span className="text-[var(--accent-text)]">{slide.num}</span>
                  <span className="truncate">{slide.label}</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Editorial 2-Column Capabilities */}
        <section className="mt-16 grid grid-cols-1 gap-8 border-t border-[var(--border-subtle)] pt-10 md:grid-cols-2">
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">{copy.sourcesTitle}</h3>
            <ul className="mt-3 space-y-2 text-sm text-[var(--text-muted)]">
              {copy.sourcesList.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#84cc16]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">{copy.outputsTitle}</h3>
            <ul className="mt-3 space-y-2 text-sm text-[var(--text-muted)]">
              {copy.outputsList.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#84cc16]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 font-mono text-xs text-[var(--text-muted)] sm:px-6">
          <span>{copy.footerNote}</span>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com/AtaCanYmc/one-wrap-to-rule-them-all"
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap hover:text-zinc-300"
            >
              GitHub
            </a>
            <a
              href="https://www.npmjs.com/package/onewrap-cli"
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap hover:text-zinc-300"
            >
              npm CLI
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
