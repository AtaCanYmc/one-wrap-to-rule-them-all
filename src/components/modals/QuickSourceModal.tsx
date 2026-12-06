import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  Film,
  Disc3,
  ExternalLink,
  Github,
  Loader2,
  MessageCircle,
  Music,
  Package,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useWrapStore } from '../../store/useWrapStore';
import { fetchGithubWrap } from '../../utils/githubWrap';
import { fetchNpmWrap } from '../../utils/npmWrap';
import { fetchPyPIWrap } from '../../utils/pypiWrap';
import { fetchDevtoWrap } from '../../utils/devtoWrap';
import { parseMediumExportFiles } from '../../utils/mediumWrap';
import { fetchDiscogsWrap } from '../../utils/discogsWrap';
import { importFileToWrap } from '../../utils/importers';
import { generateWrapFromPrompt } from '../../utils/promptToWrap';
import { fuseWraps } from '../../utils/fuseWraps';
import { buildAskAiWrappedPrompt, parseAiJsonResponse } from '../../utils/aiPromptTemplate';
import type { WrapProject } from '../../schema/wrap.schema';
import { TRANSLATIONS } from '../../i18n/translations';
import { ImportTargetControl } from './ImportTargetControl';

export type QuickSourceMode =
  | 'github'
  | 'npm'
  | 'pypi'
  | 'devto'
  | 'medium'
  | 'discogs'
  | 'ai-chat'
  | 'whatsapp'
  | 'prompt'
  | 'import'
  | 'spotify'
  | 'reading'
  | 'goodreads'
  | 'letterboxd'
  | 'fitness'
  | 'strava'
  | 'apple-health'
  | null;

interface QuickSourceModalProps {
  mode: QuickSourceMode;
  onClose: () => void;
  onComplete: () => void;
}

export function QuickSourceModal({ mode, onClose, onComplete }: QuickSourceModalProps) {
  const {
    project,
    locale,
    importTarget,
    setImportTarget,
    mergeIncomingProject,
  } = useWrapStore();
  const t = TRANSLATIONS[locale];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [username, setUsername] = useState('');
  const [npmInput, setNpmInput] = useState('');
  const [pypiInput, setPypiInput] = useState('');
  const [devtoInput, setDevtoInput] = useState('');
  const [discogsUsername, setDiscogsUsername] = useState('');
  const [aiChatTab, setAiChatTab] = useState<'upload' | 'ask'>('upload');
  const [aiChatResponse, setAiChatResponse] = useState('');
  const [promptCopied, setPromptCopied] = useState(false);
  const [npmMode, setNpmMode] = useState<'maintainer' | 'package'>('maintainer');
  const [githubPat, setGithubPat] = useState('');
  const currentYear = new Date().getFullYear();
  const [githubYear, setGithubYear] = useState(currentYear);
  const [promptText, setPromptText] = useState('');
  const [baseUrl, setBaseUrl] = useState(() => {
    try {
      return window.localStorage.getItem('onewrap.byok.baseUrl') || 'https://api.openai.com/v1';
    } catch {
      return 'https://api.openai.com/v1';
    }
  });
  const [model, setModel] = useState(() => {
    try {
      return window.localStorage.getItem('onewrap.byok.model') || 'gpt-4o-mini';
    } catch {
      return 'gpt-4o-mini';
    }
  });
  const [apiKey, setApiKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pendingIncoming, setPendingIncoming] = useState<{
    project: WrapProject;
    sourceLabel: string;
  } | null>(null);

  const sourceLabel =
    mode === 'github'
      ? 'GitHub'
      : mode === 'npm'
        ? 'npm'
        : mode === 'pypi'
          ? 'PyPI'
            : mode === 'discogs'
              ? 'Discogs'
            : mode === 'ai-chat'
            ? t.aiChat.title
          : mode === 'whatsapp'
          ? 'WhatsApp'
          : mode === 'spotify'
            ? 'Spotify'
            : mode === 'reading'
              ? t.sourceReading
              : mode === 'fitness'
                ? t.sourceFitness
                : mode === 'import'
                  ? 'CSV / JSON'
                  : t.aiSection;
  const fusionPreview = useMemo(() => {
    if (!pendingIncoming) return null;
    return fuseWraps({
      baseProject: project,
      incomingProject: pendingIncoming.project,
      sourceLabel: pendingIncoming.sourceLabel,
      mode: importTarget,
      locale,
    });
  }, [importTarget, locale, pendingIncoming, project]);

  const finishImport = () => {
    if (dialogRef.current?.open) dialogRef.current.close();
    onComplete();
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (mode !== null) {
      setError(null);
      setLoading(false);
      setDragging(false);
      setPendingIncoming(null);
      if (mode === 'npm') setNpmMode('maintainer');
      if (mode === 'ai-chat') {
        setAiChatTab('upload');
        setAiChatResponse('');
        setPromptCopied(false);
      }
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      setGithubPat('');
      setApiKey('');
      setPendingIncoming(null);
      if (dialog.open) dialog.close();
    }
  }, [mode]);

  const receiveProject = (incoming: WrapProject, label: string) => {
    if (importTarget === 'replace') {
      mergeIncomingProject(incoming, label, 'replace');
      finishImport();
      return;
    }
    setPendingIncoming({ project: incoming, sourceLabel: label });
  };

  const applyIncomingProject = () => {
    if (!pendingIncoming) return;
    mergeIncomingProject(pendingIncoming.project, pendingIncoming.sourceLabel, importTarget);
    setGithubPat('');
    setApiKey('');
    finishImport();
  };

  const handleGithubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const wrap = await fetchGithubWrap(username, project.themeId, githubPat, locale, githubYear);
      receiveProject(wrap, sourceLabel);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.aiError);
    } finally {
      setLoading(false);
    }
  };

  const handleNpmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const wrap = await fetchNpmWrap(npmInput, project.themeId, locale, npmMode);
      receiveProject(wrap, sourceLabel);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.npm.networkError);
    } finally {
      setLoading(false);
    }
  };

  const handlePypiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const wrap = await fetchPyPIWrap(pypiInput, project.themeId, locale);
      receiveProject(wrap, sourceLabel);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.pypi.networkError);
    } finally {
      setLoading(false);
    }
  };

  const handleDevtoSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const wrap = await fetchDevtoWrap(devtoInput, project.themeId, locale);
      receiveProject(wrap, 'devto');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dev.to API error');
    } finally {
      setLoading(false);
    }
  };

  const handleMediumFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || loading) return;
    setLoading(true);
    setError(null);
    try {
      const wrap = await parseMediumExportFiles(files, project.themeId, locale);
      receiveProject(wrap, 'medium');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Medium export error');
    } finally {
      setLoading(false);
    }
  };

  const handleDiscogsSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const wrap = await fetchDiscogsWrap(discogsUsername, project.themeId, locale);
      receiveProject(wrap, sourceLabel);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.discogs.networkError);
    } finally {
      setLoading(false);
    }
  };

  const processDiscogsCsv = async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const wrap = await importFileToWrap(file, project.themeId, locale);
      receiveProject(wrap, sourceLabel);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.importError);
    } finally {
      setLoading(false);
    }
  };

  const processWhatsAppFile = async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const wrap = await importFileToWrap(file, project.themeId, locale);
      receiveProject(wrap, sourceLabel);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.importError);
    } finally {
      setLoading(false);
    }
  };

  const handleAiPromptCopy = async () => {
    setError(null);
    try {
      await navigator.clipboard.writeText(buildAskAiWrappedPrompt(locale, project.themeId));
      setPromptCopied(true);
    } catch {
      setPromptCopied(false);
      setError(t.aiChat.clipboardError);
    }
  };

  const handleAiChatBuild = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!aiChatResponse.trim()) {
      setError(t.aiChat.emptyResponse);
      return;
    }
    const result = parseAiJsonResponse(aiChatResponse);
    if (!result.success) {
      setError(
        result.error.includes('Privacy check failed')
          ? t.aiChat.privateContent
          : result.error.includes('Payload limit')
            ? t.aiChat.payloadTooLarge
          : result.error.includes('WrapProject schema')
          ? `${t.schemaError}\n${result.error.split('\n').slice(1).join('\n')}`
          : t.aiChat.invalidJson
      );
      return;
    }
    receiveProject(result.project, sourceLabel);
  };

  const handlePromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      try {
        window.localStorage.setItem('onewrap.byok.baseUrl', baseUrl);
        window.localStorage.setItem('onewrap.byok.model', model);
      } catch {
        // Ignore storage errors
      }
      const res = await generateWrapFromPrompt(promptText, project.themeId, {
        baseUrl,
        model,
        apiKey,
      });
      receiveProject(res.project, sourceLabel);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.aiError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="quick-source-modal-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="center-modal-dialog"
    >
      <div className="studio-chrome source-modal-content max-h-[90dvh] overflow-y-auto overscroll-contain rounded-3xl border border-white/15 bg-[#12121c] p-4 text-white shadow-2xl sm:p-5">
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-2">
            {mode === 'github' && <Github className="h-4 w-4 text-lime-300" />}
            {mode === 'npm' && <Package className="h-4 w-4 text-rose-300" />}
            {mode === 'pypi' && <Package className="h-4 w-4 text-amber-300" />}
            {mode === 'discogs' && <Disc3 className="h-4 w-4 text-amber-200" />}
            {mode === 'ai-chat' && <MessageCircle className="h-4 w-4 text-lime-300" />}
            {mode === 'whatsapp' && <MessageCircle className="h-4 w-4 text-emerald-400" />}
            {mode === 'prompt' && <Sparkles className="h-4 w-4 text-lime-300" />}
            {mode === 'spotify' && <Music className="h-4 w-4 text-emerald-400" />}
            {(mode === 'reading' || mode === 'goodreads') && <BookOpen className="h-4 w-4 text-amber-300" />}
            {mode === 'letterboxd' && <Film className="h-4 w-4 text-orange-300" />}
            {mode === 'fitness' && <Activity className="h-4 w-4 text-rose-400" />}
            {mode === 'import' && <Upload className="h-4 w-4 text-sky-400" />}
            <h3 id="quick-source-modal-title" className="text-sm font-bold">
              {mode === 'github'
                ? t.githubLabel
                : mode === 'npm'
                  ? t.npm.title
                  : mode === 'pypi'
                    ? t.pypi.title
                    : mode === 'devto'
                      ? 'Dev.to Wrapped'
                      : mode === 'medium'
                        ? 'Medium Export'
                  : mode === 'discogs'
                    ? t.discogs.title
                  : mode === 'ai-chat'
                    ? t.aiChat.title
                  : mode === 'whatsapp'
                    ? t.whatsappModalTitle
                    : mode === 'spotify'
                      ? t.sourceSpotify
                      : mode === 'reading'
                        ? t.sourceReading
                        : mode === 'goodreads'
                          ? 'Goodreads'
                          : mode === 'letterboxd'
                            ? 'Letterboxd'
                        : mode === 'fitness'
                          ? t.sourceFitness
                          : mode === 'strava'
                            ? 'Strava'
                            : mode === 'apple-health'
                              ? 'Apple Health'
                          : mode === 'import'
                            ? t.importModalTitle
                            : t.aiSection}
            </h3>
          </div>
          <button
            type="button"
            aria-label={t.closeEditor}
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white sm:h-8 sm:w-8"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {mode !== null && (
          <div className="mt-4 space-y-3">
            <ImportTargetControl
              value={importTarget}
              onChange={setImportTarget}
              messages={t}
              slideCount={fusionPreview?.project.slides.length ?? project.slides.length}
              hashWarning={fusionPreview?.exceedsHashCap}
              droppedCount={fusionPreview?.droppedCount}
            />
            {pendingIncoming && (
              <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingIncoming(null)}
                    className="min-h-10 rounded-lg border border-white/15 px-3 text-xs font-semibold text-zinc-300 hover:bg-white/10"
                  >
                    {t.cancelFusion}
                  </button>
                  <button
                    type="button"
                    onClick={applyIncomingProject}
                    className="min-h-10 rounded-lg bg-lime-300 px-3 text-xs font-bold text-black hover:bg-lime-200"
                  >
                    {t.applyFusion}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {mode === 'github' && (
          <form onSubmit={handleGithubSubmit} className="mt-4 space-y-3">
            <p className="text-xs leading-relaxed text-zinc-400">{t.githubModalHint}</p>
            <div className="flex gap-2">
              <input
                type="text"
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={t.githubPlaceholder}
                className="min-h-11 min-w-0 flex-1 rounded-xl border border-white/15 bg-black/50 px-3.5 text-sm text-white outline-none focus:border-lime-300/60"
              />
              <select
                aria-label="Year"
                value={githubYear}
                onChange={(e) => setGithubYear(Number(e.target.value))}
                className="min-h-11 rounded-xl border border-white/15 bg-black/50 px-3 text-sm text-white outline-none focus:border-lime-300/60"
              >
                {[currentYear, currentYear - 1, currentYear - 2].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="password"
              autoComplete="off"
              value={githubPat}
              onChange={(e) => setGithubPat(e.target.value)}
              placeholder={t.githubPatPlaceholder}
              className="min-h-10 w-full rounded-xl border border-white/10 bg-black/50 px-3.5 text-xs text-zinc-200 outline-none focus:border-lime-300/60"
            />
            <a
              href="https://github.com/settings/personal-access-tokens/new?name=OneWrap&description=OneWrap%20GitHub%20Wrapped"
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-zinc-200 transition hover:border-lime-300/50 hover:bg-white/10 hover:text-white active:scale-[0.99] active:bg-white/15 motion-reduce:transition-none"
            >
              <span>{t.githubPatCreate}</span>
              <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
            </a>
            {error && <p className="text-xs text-red-400">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-lime-300 text-xs font-bold text-black transition hover:bg-lime-200 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Github className="h-4 w-4" />
              )}
              <span>{loading ? t.githubLoading : t.githubButton}</span>
            </button>
          </form>
        )}

        {mode === 'npm' && (
          <form onSubmit={handleNpmSubmit} className="mt-4 space-y-3">
            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-zinc-300">{t.npm.modeLabel}</legend>
              <div className="grid grid-cols-2 gap-2">
                {([
                  ['maintainer', t.npm.maintainerMode],
                  ['package', t.npm.packageMode],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={npmMode === value}
                    onClick={() => setNpmMode(value)}
                    className={`min-h-11 min-w-0 rounded-lg border px-2 text-xs font-semibold transition ${
                      npmMode === value
                        ? 'border-rose-300 bg-rose-300/15 text-rose-100'
                        : 'border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10'
                    } focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-200`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
            <label htmlFor="npm-wrap-input" className="block text-xs font-semibold text-zinc-300">
              {npmMode === 'maintainer' ? t.npm.maintainerMode : t.npm.packageMode}
            </label>
            <input
              id="npm-wrap-input"
              type="text"
              autoFocus
              autoComplete="off"
              value={npmInput}
              onChange={(event) => setNpmInput(event.target.value)}
              placeholder={t.npm.placeholder}
              className="min-h-11 w-full min-w-0 rounded-xl border border-white/15 bg-black/50 px-3.5 text-sm text-white outline-none focus:border-rose-300/60"
            />
            {error && (
              <p role="alert" className="break-words text-xs text-red-300">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-rose-300 px-3 text-xs font-bold text-black transition hover:bg-rose-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Package className="h-4 w-4" />}
              <span>{loading ? t.npm.loading : t.npm.button}</span>
            </button>
          </form>
        )}

        {mode === 'pypi' && (
          <form onSubmit={handlePypiSubmit} className="mt-4 space-y-3">
            <label htmlFor="pypi-wrap-input" className="block text-xs font-semibold text-zinc-300">
              {t.pypi.title}
            </label>
            <textarea
              id="pypi-wrap-input"
              autoFocus
              rows={3}
              value={pypiInput}
              onChange={(event) => setPypiInput(event.target.value)}
              placeholder={t.pypi.placeholder}
              aria-describedby="pypi-wrap-hint"
              className="w-full min-w-0 resize-y rounded-xl border border-white/15 bg-black/50 p-3.5 text-sm text-white outline-none focus:border-amber-300/60"
            />
            <p id="pypi-wrap-hint" className="break-words text-xs leading-relaxed text-zinc-400">
              {t.pypi.hint}
            </p>
            {error && (
              <p role="alert" className="break-words text-xs text-red-300">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-300 px-3 text-xs font-bold text-black transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Package className="h-4 w-4" />}
              <span>{loading ? t.pypi.loading : t.pypi.button}</span>
            </button>
          </form>
        )}

        {mode === 'devto' && (
          <form onSubmit={handleDevtoSubmit} className="space-y-3">
            <label htmlFor="devto-wrap-input" className="block text-xs font-semibold text-zinc-300">
              Dev.to Username
            </label>
            <input
              id="devto-wrap-input"
              type="text"
              value={devtoInput}
              onChange={(e) => setDevtoInput(e.target.value)}
              placeholder="ben"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-lime-300/60"
            />
            <button
              type="submit"
              disabled={loading || !devtoInput.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-lime-300 px-4 py-2.5 text-xs font-bold text-black transition hover:bg-lime-200 disabled:opacity-50"
            >
              {loading ? '...' : 'Dev.to Wrap'}
            </button>
          </form>
        )}

        {mode === 'medium' && (
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-zinc-400">
              {locale === 'tr'
                ? 'Medium Settings → Security and apps → Download your information içindeki posts/*.html dosyalarını seçin.'
                : 'Select posts/*.html files from Medium Settings → Security and apps → Download your information.'}
            </p>
            <input
              type="file"
              accept=".html,.htm"
              multiple
              onChange={(e) => void handleMediumFiles(e.target.files)}
              className="block w-full text-xs text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-white/20"
            />
          </div>
        )}

        {mode === 'discogs' && (
          <div className="mt-4 space-y-4">
            <form onSubmit={handleDiscogsSubmit} className="space-y-3">
              <label htmlFor="discogs-username" className="block text-xs font-semibold text-zinc-300">
                {t.discogs.usernameLabel}
              </label>
              <input
                id="discogs-username"
                type="text"
                autoFocus
                autoComplete="off"
                value={discogsUsername}
                onChange={(event) => setDiscogsUsername(event.target.value)}
                placeholder={t.discogs.usernamePlaceholder}
                className="min-h-11 w-full min-w-0 rounded-xl border border-white/15 bg-black/50 px-3.5 text-sm text-white outline-none focus:border-amber-200/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
              />
              <button
                type="submit"
                disabled={loading}
                className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-200 px-3 text-xs font-bold text-black transition hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Disc3 aria-hidden="true" className="h-4 w-4" />}
                <span>{loading ? t.discogs.loading : t.discogs.usernameButton}</span>
              </button>
            </form>

            <div className="space-y-3 border-t border-white/10 pt-4">
              <div>
                <h4 className="text-xs font-semibold text-zinc-200">{t.discogs.csvLabel}</h4>
                <p className="mt-1 break-words text-xs leading-relaxed text-zinc-400">{t.discogs.csvHint}</p>
              </div>
              <label htmlFor="discogs-csv-input" className="sr-only">
                {t.discogs.csvButton}
              </label>
              <input
                ref={fileInputRef}
                id="discogs-csv-input"
                type="file"
                accept=".csv,text/csv"
                aria-label={t.discogs.csvButton}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) void processDiscogsCsv(file);
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  const file = event.dataTransfer.files?.[0];
                  if (file) void processDiscogsCsv(file);
                }}
                disabled={loading}
                className={`flex min-h-20 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-3 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none ${
                  dragging
                    ? 'border-amber-200 bg-amber-200/10 text-amber-100'
                    : 'border-white/20 bg-white/5 text-zinc-200 hover:bg-white/10'
                }`}
              >
                {loading ? (
                  <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />
                ) : (
                  <Upload aria-hidden="true" className="h-5 w-5" />
                )}
                <span>{loading ? t.discogs.loading : t.discogs.csvButton}</span>
              </button>
            </div>
            {error && <p role="alert" className="break-words text-xs text-red-300">{error}</p>}
          </div>
        )}

        {mode === 'ai-chat' && (
          <div className="mt-4 space-y-3">
            <div role="tablist" aria-label={t.aiChat.title} className="grid grid-cols-2 gap-2">
              <button
                type="button"
                role="tab"
                id="ai-chat-upload-tab"
                aria-controls="ai-chat-upload-panel"
                aria-selected={aiChatTab === 'upload'}
                autoFocus
                onClick={() => {
                  setAiChatTab('upload');
                  setError(null);
                }}
                className={`min-h-11 rounded-lg border px-2 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-200 ${
                  aiChatTab === 'upload'
                    ? 'border-lime-300 bg-lime-300/15 text-lime-100'
                    : 'border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10'
                }`}
              >
                {t.aiChat.uploadTab}
              </button>
              <button
                type="button"
                role="tab"
                id="ai-chat-ask-tab"
                aria-controls="ai-chat-ask-panel"
                aria-selected={aiChatTab === 'ask'}
                onClick={() => {
                  setAiChatTab('ask');
                  setError(null);
                }}
                className={`min-h-11 rounded-lg border px-2 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-200 ${
                  aiChatTab === 'ask'
                    ? 'border-lime-300 bg-lime-300/15 text-lime-100'
                    : 'border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10'
                }`}
              >
                {t.aiChat.askTab}
              </button>
            </div>

            {aiChatTab === 'upload' ? (
              <section
                role="tabpanel"
                id="ai-chat-upload-panel"
                aria-labelledby="ai-chat-upload-tab"
                className="space-y-3"
              >
                <p className="text-xs leading-relaxed text-zinc-300">{t.aiChat.uploadSummary}</p>
                <ul className="space-y-1.5 rounded-xl border border-white/10 bg-black/30 p-3 text-xs leading-relaxed text-zinc-400">
                  <li>{t.aiChat.chatgptInstructions}</li>
                  <li>{t.aiChat.claudeInstructions}</li>
                  <li>{t.aiChat.geminiInstructions}</li>
                </ul>
                <label htmlFor="ai-chat-upload-input" className="sr-only">
                  {t.aiChat.uploadLabel}
                </label>
                <input
                  ref={fileInputRef}
                  id="ai-chat-upload-input"
                  type="file"
                  accept=".json,.zip,application/json,application/zip"
                  aria-label={t.aiChat.uploadLabel}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (file) void processWhatsAppFile(file);
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDragging(false);
                    const file = event.dataTransfer.files?.[0];
                    if (file) void processWhatsAppFile(file);
                  }}
                  disabled={loading}
                  className={`flex min-h-20 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-3 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-200 disabled:cursor-not-allowed disabled:opacity-60 ${
                    dragging
                      ? 'border-lime-300 bg-lime-300/10 text-lime-100'
                      : 'border-white/20 bg-white/5 text-zinc-200 hover:bg-white/10'
                  }`}
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />
                  ) : (
                    <Upload className="h-5 w-5" />
                  )}
                  <span>{loading ? t.aiChat.buildLoading : t.aiChat.uploadButton}</span>
                </button>
                <p className="text-[11px] leading-relaxed text-zinc-400">{t.aiChat.privacyNote}</p>
                {error && <p role="alert" className="break-words text-xs text-red-300">{error}</p>}
              </section>
            ) : (
              <section
                role="tabpanel"
                id="ai-chat-ask-panel"
                aria-labelledby="ai-chat-ask-tab"
                className="space-y-3"
              >
                <p className="text-xs leading-relaxed text-zinc-300">{t.aiChat.privacyNote}</p>
                <button
                  type="button"
                  onClick={() => void handleAiPromptCopy()}
                  className="min-h-11 w-full rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-semibold text-zinc-100 transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-200"
                >
                  {promptCopied ? t.aiChat.promptCopied : t.aiChat.promptCopy}
                </button>
                <form onSubmit={handleAiChatBuild} className="space-y-3">
                  <label htmlFor="ai-chat-response" className="block text-xs font-semibold text-zinc-300">
                    {t.aiChat.responseLabel}
                  </label>
                  <textarea
                    id="ai-chat-response"
                    autoFocus
                    rows={6}
                    value={aiChatResponse}
                    onChange={(event) => setAiChatResponse(event.target.value)}
                    placeholder={t.aiChat.responsePlaceholder}
                    className="w-full min-w-0 resize-y rounded-xl border border-white/15 bg-black/50 p-3 text-xs text-white outline-none focus:border-lime-300/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-200"
                  />
                  {error && <p role="alert" className="max-h-28 overflow-auto whitespace-pre-wrap break-words text-xs text-red-300">{error}</p>}
                  <button
                    type="submit"
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-lime-300 px-3 text-xs font-bold text-black transition hover:bg-lime-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-200"
                  >
                    {t.aiChat.buildWrap}
                  </button>
                </form>
              </section>
            )}
          </div>
        )}

        {mode === 'whatsapp' && (
          <div className="mt-4 space-y-4">
            <ol className="space-y-2 rounded-2xl border border-white/10 bg-black/30 p-3.5 text-xs leading-relaxed text-zinc-300">
              <li>{t.whatsappStep1}</li>
              <li>{t.whatsappStep2}</li>
              <li>{t.whatsappStep3}</li>
            </ol>

            <input
              ref={fileInputRef}
              type="file"
              accept=".txt"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void processWhatsAppFile(file);
              }}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) void processWhatsAppFile(file);
              }}
              disabled={loading}
              className={`flex min-h-24 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-4 text-xs font-semibold transition ${
                dragging
                  ? 'border-emerald-400 bg-emerald-400/15 text-emerald-200'
                  : 'border-white/20 bg-white/5 text-zinc-200 hover:border-emerald-400/60 hover:bg-white/10'
              }`}
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
              ) : (
                <Upload className="h-5 w-5 text-emerald-400" />
              )}
              <span>{t.whatsappDropzone}</span>
            </button>

            {error && <p className="text-xs text-red-400">{error}</p>}
          </div>
        )}

        {mode === 'prompt' && (
          <form onSubmit={handlePromptSubmit} className="mt-4 space-y-3">
            <textarea
              autoFocus
              rows={4}
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              placeholder={t.aiPlaceholder}
              className="w-full rounded-xl border border-white/15 bg-black/50 p-3 text-xs text-white outline-none focus:border-lime-300/60"
            />

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-zinc-400">{t.byokBaseUrl}</label>
                <input
                  type="url"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  className="min-h-10 w-full rounded-xl border border-white/10 bg-black/50 px-2.5 text-xs text-zinc-200 outline-none focus:border-lime-300/60"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-zinc-400">{t.byokModel}</label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="min-h-10 w-full rounded-xl border border-white/10 bg-black/50 px-2.5 text-xs text-zinc-200 outline-none focus:border-lime-300/60"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-zinc-400">{t.byokApiKey}</label>
              <input
                type="password"
                autoComplete="off"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-..."
                className="min-h-10 w-full rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-zinc-200 outline-none focus:border-lime-300/60"
              />
            </div>

            <p className="text-[11px] leading-relaxed text-zinc-400">{t.byokHint}</p>
            {error && <p className="text-xs text-red-400">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-lime-300 text-xs font-bold text-black transition hover:bg-lime-200 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>{loading ? t.aiGenerating : t.aiGenerate}</span>
            </button>
          </form>
        )}

        {(mode === 'import' || mode === 'spotify' || mode === 'reading' || mode === 'goodreads' || mode === 'letterboxd' || mode === 'fitness' || mode === 'strava' || mode === 'apple-health') && (
          <div className="mt-4 space-y-4">
            <div className="space-y-2 rounded-2xl border border-white/10 bg-black/30 p-3.5 text-xs leading-relaxed text-zinc-300">
              {mode === 'spotify' && <p>{t.spotifyHint}</p>}
              {(mode === 'reading' || mode === 'goodreads' || mode === 'letterboxd') && <p>{t.readingHint}</p>}
              {(mode === 'fitness' || mode === 'strava' || mode === 'apple-health') && <p>{t.fitnessHint}</p>}
              {mode === 'import' && (
                <>
                  <p>{t.importCsvHint}</p>
                  <pre className="overflow-x-auto rounded-lg bg-black/50 p-2 font-mono text-[11px] text-zinc-400">
                    {`Category,Amount\nCoffee,420\nBooks,180`}
                  </pre>
                  <p>{t.importJsonHint}</p>
                </>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept={
                mode === 'spotify'
                  ? '.json'
                  : mode === 'reading' || mode === 'goodreads' || mode === 'letterboxd'
                    ? '.csv'
                    : mode === 'fitness'
                      ? '.csv,.xml'
                      : '.csv,.json,.xml'
              }
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void processWhatsAppFile(file);
              }}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) void processWhatsAppFile(file);
              }}
              disabled={loading}
              className={`flex min-h-24 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-4 text-xs font-semibold transition ${
                dragging
                  ? 'border-sky-400 bg-sky-400/15 text-sky-200'
                  : 'border-white/20 bg-white/5 text-zinc-200 hover:border-sky-400/60 hover:bg-white/10'
              }`}
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin text-sky-400" />
              ) : (
                <Upload className="h-5 w-5 text-sky-400" />
              )}
              <span>{t.importDropzone}</span>
            </button>

            {error && <p className="text-xs text-red-400">{error}</p>}
          </div>
        )}
      </div>
    </dialog>
  );
}
