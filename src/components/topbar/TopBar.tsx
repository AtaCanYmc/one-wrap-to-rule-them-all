import { useState } from 'react';
import { Check, Film, Loader2, Moon, Scan, Share2, SlidersHorizontal, Sun, Volume2, VolumeX } from 'lucide-react';
import { getSampleWraps } from '../../data/sampleWraps';
import { THEME_LIST } from '../../schema/themes';
import type { ThemeId } from '../../schema/wrap.schema';
import { useWrapStore } from '../../store/useWrapStore';
import { copyShareUrl } from '../../utils/shareUrl';
import { importWithRetry } from '../../utils/lazyImport';
import { sanitizeProjectForShare } from '../../utils/shareSafe';
import { LOCALES, TRANSLATIONS, type Locale } from '../../i18n/translations';
import { unlockAudioContext } from '../../engine/audio';

export function TopBar() {
  const {
    project,
    locale,
    soundEnabled,
    safeZoneMode,
    shareSafeMode,
    toggleSound,
    selectSample,
    setTheme,
    setLocale,
    setEditorOpen,
    toggleSafeZone,
  } = useWrapStore();
  const t = TRANSLATIONS[locale];
  const samples = getSampleWraps(locale);
  const [copied, setCopied] = useState(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);

  const handleCopy = async () => {
    const target = shareSafeMode ? sanitizeProjectForShare(project, locale) : project;
    const ok = await copyShareUrl(target);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExportMp4 = async () => {
    if (exportProgress !== null) return;
    setExportProgress(0);
    try {
      const target = shareSafeMode ? sanitizeProjectForShare(project, locale) : project;
      const { exportProjectToVideo } = await importWithRetry(() => import('../../engine/exportMp4'));
      const result = await exportProjectToVideo(target, {
        audioMode: project.soundPreset === 'off' ? 'none' : 'sfx',
        onProgress: setExportProgress,
        locale,
      });
      const safeId = project.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'wrap';
      const url = URL.createObjectURL(result.blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `onewrap-${safeId}.${result.extension}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : t.mp4Error);
    } finally {
      setExportProgress(null);
    }
  };

  return (
    <header className="flex flex-col gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-chrome)] px-4 py-3 text-[var(--text-primary)] lg:flex-row lg:items-center lg:justify-between lg:gap-4">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => useWrapStore.getState().setActiveView('landing')}
          title="OneWrap"
          className="flex min-w-0 items-center gap-2.5 text-left transition hover:opacity-85"
        >
          <img
            src="icon.svg"
            alt=""
            width={32}
            height={32}
            className="h-9 w-9 shrink-0 rounded-xl sm:h-8 sm:w-8"
          />
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-[var(--text-primary)]">OneWrap</div>
            <div className="truncate text-[11px] text-[var(--text-muted)]">{project.title}</div>
          </div>
        </button>
        <button
          type="button"
          data-testid="color-mode-toggle"
          aria-label="Toggle color mode"
          onClick={() => useWrapStore.getState().toggleColorMode()}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-primary)] transition hover:opacity-80"
        >
          {useWrapStore((s) => s.colorMode) === 'dark' ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>
      </div>

      <div
        data-testid="mobile-actions"
        className="grid grid-cols-4 gap-2 lg:hidden"
      >
          <button
            type="button"
            aria-label={soundEnabled ? t.mute : t.unmute}
            aria-pressed={soundEnabled}
            title={soundEnabled ? t.mute : t.unmute}
            onClick={() => {
              if (!soundEnabled) unlockAudioContext();
              toggleSound();
            }}
            className="flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border border-white/10 bg-white/5 text-white transition hover:bg-white/10"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            <span className="max-w-full truncate text-[9px] leading-3">{soundEnabled ? t.mute : t.unmute}</span>
          </button>
          <button
            type="button"
            aria-label={exportProgress !== null ? `${t.mp4} ${exportProgress}%` : t.mp4}
            title={t.mp4}
            onClick={handleExportMp4}
            disabled={exportProgress !== null}
            className="flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border border-white/10 bg-white/5 text-xs font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {exportProgress !== null ? (
              <span className="flex items-center gap-1">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                %{exportProgress}
              </span>
            ) : (
              <>
                <Film className="h-4 w-4" />
                <span className="max-w-full truncate text-[9px] font-medium leading-3">{t.mp4}</span>
              </>
            )}
          </button>

          <button
            type="button"
            aria-label={copied ? t.copied : t.share}
            title={copied ? t.copied : t.share}
            onClick={handleCopy}
            className="flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border border-white/10 bg-white/5 text-xs font-semibold text-white transition hover:bg-white/10"
          >
            {copied ? <Check className="h-4 w-4 text-lime-300" /> : <Share2 className="h-4 w-4" />}
            <span className="max-w-full truncate text-[9px] leading-3">{copied ? t.copied : t.share}</span>
          </button>

          <button
            type="button"
            aria-label={t.edit}
            title={t.edit}
            onClick={() => setEditorOpen(true)}
            className="flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl bg-lime-300 text-xs font-bold text-black transition hover:bg-lime-200"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="max-w-full truncate text-[9px] leading-3">{t.edit}</span>
          </button>
      </div>

      <div className="grid grid-cols-3 gap-2 lg:flex lg:items-center">
        <select
          aria-label={t.selectSample}
          value={samples.some((s) => s.id === project.id) ? project.id : ''}
          onChange={(e) => {
            if (e.target.value) selectSample(e.target.value);
          }}
          className="ui-select h-11 w-full min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3 text-xs font-medium text-[var(--text-primary)] outline-none focus:border-lime-400 lg:h-9 lg:w-auto"
        >
          <option value="" disabled>
            {t.customProject}
          </option>
          {samples.map((sample) => (
            <option key={sample.id} value={sample.id}>
              {sample.title}
            </option>
          ))}
        </select>

        <select
          aria-label={t.selectTheme}
          value={project.themeId}
          onChange={(e) => setTheme(e.target.value as ThemeId)}
          className="ui-select h-11 w-full min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3 text-xs font-medium text-[var(--text-primary)] outline-none focus:border-lime-400 lg:h-9 lg:w-auto"
        >
          {THEME_LIST.map((themeItem) => (
            <option key={themeItem.id} value={themeItem.id}>
              {themeItem.name}
            </option>
          ))}
        </select>

        <select
          aria-label={t.selectLanguage}
          value={locale}
          onChange={(e) => setLocale(e.target.value as Locale)}
          className="ui-select h-11 w-full min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3 text-xs font-medium text-[var(--text-primary)] outline-none focus:border-lime-400 lg:h-9 lg:w-auto"
        >
          {LOCALES.map((loc) => (
            <option key={loc.id} value={loc.id}>
              {loc.label}
            </option>
          ))}
        </select>

        <span aria-hidden="true" className="hidden h-4 w-px bg-[var(--border-subtle)] lg:block" />

        <button
          type="button"
          aria-label={soundEnabled ? t.mute : t.unmute}
          aria-pressed={soundEnabled}
          title={soundEnabled ? t.mute : t.unmute}
          onClick={() => {
            if (!soundEnabled) unlockAudioContext();
            toggleSound();
          }}
          className={`hidden min-h-9 items-center justify-center rounded-xl border px-2.5 py-1.5 transition lg:flex ${
            soundEnabled
              ? 'border-[#65a30d] bg-[#c4ff3d]/25 text-[var(--accent-text)]'
              : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-primary)] hover:opacity-80'
          }`}
        >
          {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>

        <button
          type="button"
          aria-label={t.safeZoneLabel}
          aria-pressed={safeZoneMode !== 'off'}
          title={t.safeZoneLabel}
          onClick={toggleSafeZone}
          className={`hidden min-h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition lg:flex ${
            safeZoneMode !== 'off'
              ? 'border-[#65a30d] bg-[#c4ff3d]/25 text-[var(--accent-text)]'
              : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-primary)] hover:opacity-80'
          }`}
        >
          <Scan className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={handleExportMp4}
          disabled={exportProgress !== null}
          className="hidden min-h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-60 lg:flex"
        >
          {exportProgress !== null ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>%{exportProgress}</span>
            </>
          ) : (
            <>
              <Film className="h-3.5 w-3.5" />
              <span>{t.mp4}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="hidden min-h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:opacity-80 lg:flex"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-lime-300" />
              <span>{t.copied}</span>
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5" />
              <span>{t.share}</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
