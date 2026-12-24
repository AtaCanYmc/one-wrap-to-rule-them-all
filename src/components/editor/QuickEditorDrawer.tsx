import { useEffect, useRef, useState } from 'react';
import { importWithRetry } from '../../utils/lazyImport';
import {
  Activity,
  Archive,
  ArrowDown,
  ArrowUp,
  BookOpen,
  FileText,
  Check,
  Code2,
  Disc3,
  Film,
  Github,
  GripVertical,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Music,
  Package,
  Plus,
  Redo2,
  Share2,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { getSampleWraps, SAMPLE_IDS } from '../../data/sampleWraps';
import { deleteDraft, listDrafts, saveDraft, type DraftRecord } from '../../utils/draftsDb';
import { BRAND_PALETTES, resolveTheme, THEME_LIST } from '../../schema/themes';
import { WrapProjectSchema, type CustomTheme, type Slide, type SoundPreset } from '../../schema/wrap.schema';
import { useWrapStore } from '../../store/useWrapStore';
import { copyEmbedCode, copyShareUrl } from '../../utils/shareUrl';
import { createTemplatePackBlob } from '../../utils/templatePack';
import { TRANSLATIONS } from '../../i18n/translations';
import { QuickSourceModal, type QuickSourceMode } from '../modals/QuickSourceModal';
import { ImportTargetControl } from '../modals/ImportTargetControl';
import { SlideFormEditor } from './SlideFormEditor';
import type { ExportAudioMode } from '../../engine/exportAudio';
import { sanitizeProjectForShare } from '../../utils/shareSafe';

type StepIndex = 0 | 1 | 2 | 3;

interface QuickEditorDrawerProps {
  isDesktop?: boolean;
}

export function QuickEditorDrawer({ isDesktop: isDesktopProp }: QuickEditorDrawerProps = {}) {
  const {
    project,
    past,
    future,
    fusionSources,
    importTarget,
    activeSlideIndex,
    locale,
    isEditorOpen,
    safeZoneMode,
    shareSafeMode,
    toggleShareSafeMode,
    setEditorOpen,
    setProject,
    setImportTarget,
    selectSample,
    setTheme,
    setCustomTheme,
    setBrandKit,
    setSoundPreset,
    setSafeZoneMode,
    addSlide,
    updateSlide,
    removeSlide,
    reorderSlides,
    undo,
    redo,
    setActiveSlideIndex,
  } = useWrapStore();

  const t = TRANSLATIONS[locale];
  const samples = getSampleWraps(locale);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<StepIndex>(0);
  const [jsonText, setJsonText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<QuickSourceMode>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [mp4Progress, setMp4Progress] = useState<number | null>(null);
  const [zipLoading, setZipLoading] = useState(false);
  const [drafts, setDrafts] = useState<DraftRecord[]>([]);

  useEffect(() => {
    void listDrafts().then(setDrafts);
  }, []);

  useEffect(() => {
    if (SAMPLE_IDS.has(project.id)) return;
    const timer = window.setTimeout(() => {
      void saveDraft(project).then(() => listDrafts().then(setDrafts));
    }, 800);
    return () => window.clearTimeout(timer);
  }, [project]);
  const [audioMode, setAudioMode] = useState<ExportAudioMode>('sfx');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [isDesktopLocal, setIsDesktopLocal] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false
  );
  const isDesktop = isDesktopProp ?? isDesktopLocal;

  useEffect(() => {
    if (isDesktopProp !== undefined) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktopLocal(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [isDesktopProp]);

  const activeTheme = resolveTheme(project.themeId, project.customTheme);
  const activeFont: CustomTheme['fontStyle'] =
    project.customTheme?.fontStyle ??
    (project.themeId === 'editorial-noir' ||
    project.themeId === 'terracotta-warm' ||
    project.themeId === 'cobalt-gold'
      ? 'serif'
      : project.themeId === 'cyber-brutalism'
        ? 'mono'
        : 'sans');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || isDesktop) return;

    if (isEditorOpen) {
      setError(null);
      setStep(0);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isEditorOpen, isDesktop]);

  useEffect(() => {
    if (isEditorOpen) {
      setJsonText(JSON.stringify(project, null, 2));
    }
  }, [isEditorOpen, project]);

  const handleApplyJson = () => {
    try {
      const parsed = JSON.parse(jsonText);
      const result = WrapProjectSchema.safeParse(parsed);
      if (!result.success) {
        setError(result.error.issues[0]?.message ?? t.schemaError);
        return;
      }
      setProject(result.data);
      setError(null);
    } catch {
      setError(t.jsonSyntaxError);
    }
  };

  const handleAddStatSlide = () => {
    const newSlide: Slide = {
      id: `stat-${Date.now()}`,
      type: 'big-stat',
      durationMs: 5500,
      kicker: 'YENİ METRİK',
      value: 365,
      unit: 'gün',
      label: 'Kesintisiz üretim ve öğrenme',
      comparison: 'Her gün küçük bir adım.',
    };
    addSlide(newSlide);
  };

  const handleAddComparisonSlide = () => {
    const newSlide: Slide = {
      id: `comp-${Date.now()}`,
      type: 'comparison',
      durationMs: 6000,
      kicker: 'KARŞILAŞTIRMA',
      title: 'Geçen Yıla Göre Değişim',
      beforeLabel: 'Önce',
      beforeValue: '42',
      afterLabel: 'Sonra',
      afterValue: '84',
      deltaLabel: '+100%',
      beforePercent: 50,
      afterPercent: 100,
    };
    addSlide(newSlide);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const url = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 64, 64);
        const dataUrl = canvas.toDataURL('image/png');
        setBrandKit({
          name: project.brandKit?.name || project.title.slice(0, 30) || 'Team',
          logoUrl: dataUrl,
        });
      }
      URL.revokeObjectURL(url);
    } catch {
      setError(t.importError);
    }
  };

  const handleDownloadOgCard = async () => {
    setError(null);
    try {
      const target = shareSafeMode ? sanitizeProjectForShare(project, locale) : project;
      const { exportProjectToOgPng } = await importWithRetry(() => import('../../engine/exportOgCard'));
      const blob = await exportProjectToOgPng(target, locale);
      const safeId = project.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'wrap';
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `onewrap-og-${safeId}.png`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.ogCardError);
    }
  };

  const handleExportMp4 = async () => {
    if (mp4Progress !== null) return;
    setError(null);
    setMp4Progress(0);
    try {
      const target = shareSafeMode ? sanitizeProjectForShare(project, locale) : project;
      const { exportProjectToVideo } = await importWithRetry(() => import('../../engine/exportMp4'));
      const result = await exportProjectToVideo(target, {
        audioMode,
        audioFile,
        onProgress: setMp4Progress,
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
      setError(err instanceof Error ? err.message : t.mp4Error);
    } finally {
      setMp4Progress(null);
    }
  };

  const handleExportZip = async () => {
    if (zipLoading) return;
    setError(null);
    setZipLoading(true);
    try {
      const target = shareSafeMode ? sanitizeProjectForShare(project, locale) : project;
      const { exportSlidesToZip } = await importWithRetry(() => import('../../engine/exportSlidesZip'));
      const blob = await exportSlidesToZip(target, locale);
      const safeId = project.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'wrap';
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `onewrap-${safeId}-slides.zip`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.ogCardError);
    } finally {
      setZipLoading(false);
    }
  };

  const handleExportPdf = async () => {
    if (zipLoading) return;
    setError(null);
    setZipLoading(true);
    try {
      const target = shareSafeMode ? sanitizeProjectForShare(project, locale) : project;
      const { buildShareUrl } = await importWithRetry(() => import('../../utils/shareUrl'));
      const { exportProjectToLinkedInPdf } = await importWithRetry(() => import('../../engine/exportPdfCarousel'));
      const blob = await exportProjectToLinkedInPdf(target, buildShareUrl(target), locale);
      const safeId = project.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'wrap';
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `onewrap-${safeId}-linkedin-4x5.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.ogCardError);
    } finally {
      setZipLoading(false);
    }
  };

  const handleCopyEmbed = async () => {
    const ok = await copyEmbedCode(project);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExportPack = () => {
    const blob = createTemplatePackBlob(project);
    const safeId = project.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'wrap';
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeId}.onewrap.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyLink = async () => {
    const ok = await copyShareUrl(project);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const steps: Array<{ id: StepIndex; label: string }> = [
    { id: 0, label: t.stepSource },
    { id: 1, label: t.stepDesign },
    { id: 2, label: t.stepSlides },
    { id: 3, label: t.stepExport },
  ];

  const editorContent = (
    <>
      <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
        <h2 id="quick-editor-title" className="text-base font-bold">
          {t.editorTitle}
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={t.undoLabel}
            disabled={past.length === 0}
            onClick={undo}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 lg:h-8 lg:w-8"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={t.redoLabel}
            disabled={future.length === 0}
            onClick={redo}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 lg:h-8 lg:w-8"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          {!isDesktop && (
            <button
              type="button"
              aria-label={t.closeEditor}
              onClick={() => setEditorOpen(false)}
              className="flex h-11 w-11 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white lg:h-8 lg:w-8"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

        <nav aria-label="Editor steps" className="mt-3 grid grid-cols-4 gap-1.5">
          {steps.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-current={step === s.id ? 'step' : undefined}
              onClick={() => setStep(s.id)}
              className={`min-h-11 truncate rounded-xl border px-1.5 text-[11px] font-semibold transition lg:min-h-8 lg:px-2 ${
                step === s.id
                  ? 'border-lime-300 bg-lime-300/15 text-lime-200'
                  : 'border-white/10 bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-zinc-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </nav>

        <div className="mt-4 flex-1 space-y-5 overflow-y-auto pr-1">
          {step === 0 && (
            <>
              {drafts.length > 0 && (
                <div className="space-y-1.5 rounded-2xl border border-white/10 bg-black/25 p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    {locale === 'tr' ? 'Kayıtlı Taslaklar' : 'Saved Drafts'}
                  </div>
                  <div className="space-y-1">
                    {drafts.slice(0, 4).map((d) => (
                      <div key={d.id} className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setProject(d.project)}
                          className="min-w-0 flex-1 truncate rounded-lg px-2 py-1 text-left text-xs font-medium text-zinc-200 hover:bg-white/10"
                        >
                          {d.title}
                        </button>
                        <button
                          type="button"
                          aria-label="Delete draft"
                          onClick={() => void deleteDraft(d.id).then(() => listDrafts().then(setDrafts))}
                          className="rounded-lg p-1 text-zinc-500 hover:bg-white/10 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <ImportTargetControl
                value={importTarget}
                onChange={setImportTarget}
                messages={t}
                slideCount={project.slides.length}
              />
              {fusionSources.length > 0 && (
                <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="text-xs font-semibold text-zinc-300">{t.fusionSources}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {fusionSources.map((source) => (
                      <span
                        key={source}
                        className="max-w-full break-words rounded-md border border-white/15 px-2 py-1 text-[11px] text-zinc-300"
                      >
                        {source}
                      </span>
                    ))}
                  </div>
                  <p className="text-[11px] leading-relaxed text-zinc-400">{t.undoMergeHint}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal('github')}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-lime-300 px-2.5 text-xs font-bold text-black transition hover:bg-lime-200 lg:min-h-10"
                >
                  <Github className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">GitHub</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('npm')}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-rose-300/40 bg-rose-300/10 px-2.5 text-xs font-semibold text-rose-100 transition hover:bg-rose-300/20 lg:min-h-10"
                >
                  <Package className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">npm</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('pypi')}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-300/10 px-2.5 text-xs font-semibold text-amber-100 transition hover:bg-amber-300/20 lg:min-h-10"
                >
                  <Package className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">PyPI</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('discogs')}
                  className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-200/35 bg-amber-200/10 px-2.5 text-xs font-semibold text-amber-100 transition hover:bg-amber-200/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 lg:min-h-10 motion-reduce:transition-none"
                >
                  <Disc3 aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Discogs</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('devto')}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-400/10 px-2.5 text-xs font-semibold text-sky-100 transition hover:bg-sky-400/20 lg:min-h-10"
                >
                  <Code2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Dev.to</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('medium')}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-zinc-400/35 bg-zinc-400/10 px-2.5 text-xs font-semibold text-zinc-100 transition hover:bg-zinc-400/20 lg:min-h-10"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Medium</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('whatsapp')}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-2.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-400/25 lg:min-h-10"
                >
                  <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('prompt')}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-lime-300/40 bg-lime-300/15 px-2.5 text-xs font-bold text-lime-200 transition hover:bg-lime-300/25 lg:min-h-10"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t.aiSection}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('ai-chat')}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-2.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/10 lg:min-h-10"
                >
                  <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t.aiChat.title}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('spotify')}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-2.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-400/20 lg:min-h-10"
                >
                  <Music className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Spotify</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('goodreads')}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-amber-300/30 bg-amber-300/10 px-2.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-300/20 lg:min-h-10"
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Goodreads</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('letterboxd')}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-orange-300/30 bg-orange-300/10 px-2.5 text-xs font-semibold text-orange-200 transition hover:bg-orange-300/20 lg:min-h-10"
                >
                  <Film className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Letterboxd</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('strava')}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-orange-400/30 bg-orange-400/10 px-2.5 text-xs font-semibold text-orange-200 transition hover:bg-orange-400/20 lg:min-h-10"
                >
                  <Activity className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Strava</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('apple-health')}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-400/10 px-2.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-400/20 lg:min-h-10"
                >
                  <Activity className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Apple Health</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal('import')}
                  className="col-span-2 flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-zinc-200 transition hover:bg-white/10 lg:min-h-10"
                >
                  <Upload className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t.importModalTitle}</span>
                </button>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  {t.samplesLabel}
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {samples.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => selectSample(s.id)}
                      className={`min-h-11 rounded-xl border px-3 py-2 text-left text-xs font-medium transition lg:min-h-9 ${
                        project.id === s.id
                          ? 'border-lime-300 bg-lime-300/10 text-lime-200'
                          : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      {s.title}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  {t.themeLabel}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {THEME_LIST.map((themeItem) => (
                    <button
                      key={themeItem.id}
                      type="button"
                      onClick={() => setTheme(themeItem.id)}
                      className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition lg:min-h-9 ${
                        project.themeId === themeItem.id && !project.customTheme
                          ? 'border-lime-300 bg-lime-300/10 text-lime-200'
                          : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded-full border border-white/20"
                        style={{ backgroundColor: themeItem.accent }}
                      />
                      <span className="truncate">{themeItem.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="soundtrack-preset"
                  className="text-xs font-semibold uppercase tracking-wider text-zinc-400"
                >
                  {t.soundtrackLabel}
                </label>
                <select
                  id="soundtrack-preset"
                  value={project.soundPreset ?? 'auto'}
                  onChange={(event) => setSoundPreset(event.target.value as SoundPreset)}
                  className="ui-select h-11 w-full min-w-0 rounded-xl border border-white/10 bg-white/5 px-3 text-xs font-medium text-zinc-200 outline-none focus:border-lime-300/60"
                >
                  <option value="auto" className="bg-zinc-900">
                    {t.soundtrackAuto}
                  </option>
                  <option value="acid-pulse" className="bg-zinc-900">Acid Pulse</option>
                  <option value="noir-lofi" className="bg-zinc-900">Noir Lo-Fi</option>
                  <option value="vapor-synth" className="bg-zinc-900">Vapor Synth</option>
                  <option value="cyber-arp" className="bg-zinc-900">Cyber Arp</option>
                  <option value="matcha-ambient" className="bg-zinc-900">Matcha Ambient</option>
                  <option value="golden-bossa" className="bg-zinc-900">Golden Bossa</option>
                  <option value="midnight-techno" className="bg-zinc-900">Midnight Techno</option>
                  <option value="chiptune-arcade" className="bg-zinc-900">Chiptune Arcade</option>
                  <option value="cinematic-swell" className="bg-zinc-900">Cinematic Swell</option>
                  <option value="off" className="bg-zinc-900">
                    {t.soundtrackOff}
                  </option>
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    {t.customThemeLabel}
                  </label>
                  {project.customTheme && (
                    <button
                      type="button"
                      onClick={() => setCustomTheme(undefined)}
                      className="text-[11px] font-medium text-zinc-400 hover:text-white"
                    >
                      {t.resetTheme}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex min-h-11 items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 text-xs text-zinc-300 lg:min-h-9">
                    <span>{t.bgLabel}</span>
                    <input
                      type="color"
                      value={activeTheme.bgBase}
                      onChange={(e) =>
                        setCustomTheme({
                          bgBase: e.target.value,
                          accent: activeTheme.accent,
                          fontStyle: activeFont,
                        })
                      }
                      className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                  </label>
                  <label className="flex min-h-11 items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 text-xs text-zinc-300 lg:min-h-9">
                    <span>{t.accentLabel}</span>
                    <input
                      type="color"
                      value={activeTheme.accent}
                      onChange={(e) =>
                        setCustomTheme({
                          bgBase: activeTheme.bgBase,
                          accent: e.target.value,
                          fontStyle: activeFont,
                        })
                      }
                      className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['sans', 'serif', 'mono'] as const).map((font) => (
                    <button
                      key={font}
                      type="button"
                      onClick={() =>
                        setCustomTheme({
                          bgBase: activeTheme.bgBase,
                          accent: activeTheme.accent,
                          fontStyle: font,
                        })
                      }
                      className={`min-h-11 rounded-xl border text-xs font-semibold uppercase transition lg:min-h-9 ${
                        activeFont === font
                          ? 'border-lime-300 bg-lime-300/10 text-lime-200'
                          : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      {font}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    {t.brandKitLabel}
                  </label>
                  {project.brandKit && (
                    <button
                      type="button"
                      onClick={() => setBrandKit(undefined)}
                      className="text-[11px] font-medium text-zinc-400 hover:text-white"
                    >
                      {t.resetTheme}
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={60}
                    value={project.brandKit?.name ?? ''}
                    placeholder={t.brandNamePlaceholder}
                    onChange={(e) => {
                      const name = e.target.value;
                      if (!name.trim() && !project.brandKit?.logoUrl) {
                        setBrandKit(undefined);
                      } else {
                        setBrandKit({ name: name || 'Team', logoUrl: project.brandKit?.logoUrl });
                      }
                    }}
                    className="min-h-11 flex-1 rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-zinc-200 outline-none focus:border-lime-300/60 lg:min-h-9"
                  />
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/10 bg-white/5 px-3 text-xs font-semibold text-zinc-200 hover:bg-white/10 lg:min-h-9"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{t.brandLogoButton}</span>
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {BRAND_PALETTES.map((palette) => (
                    <button
                      key={palette.id}
                      type="button"
                      onClick={() => setCustomTheme(palette.customTheme)}
                      className="flex min-h-11 items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 text-[11px] font-medium text-zinc-300 hover:bg-white/10 lg:min-h-9"
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: palette.customTheme.accent }}
                      />
                      <span className="truncate">{palette.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    {t.slidesLabel} ({project.slides.length})
                  </label>
                  <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-none">
                    <button
                      type="button"
                      onClick={handleAddComparisonSlide}
                      className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-center text-[11px] font-semibold text-white hover:bg-white/20 lg:flex-none lg:whitespace-nowrap lg:px-2.5 lg:min-h-8"
                    >
                      <Plus className="h-3 w-3" />
                      <span className="truncate">{t.addComparison}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAddStatSlide}
                      className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-center text-[11px] font-semibold text-white hover:bg-white/20 lg:flex-none lg:whitespace-nowrap lg:px-2.5 lg:min-h-8"
                    >
                      <Plus className="h-3 w-3" />
                      <span className="truncate">{t.addStat}</span>
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {project.slides.map((slide, idx) => (
                    <div
                      key={slide.id}
                      draggable
                      onDragStart={() => setDragIndex(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIndex !== null && dragIndex !== idx) {
                          reorderSlides(dragIndex, idx);
                        }
                        setDragIndex(null);
                      }}
                      onDragEnd={() => setDragIndex(null)}
                      className={`flex items-center gap-1 rounded-xl border px-2 py-1 text-xs transition ${
                        activeSlideIndex === idx
                          ? 'border-lime-300/60 bg-lime-300/10'
                          : 'border-white/10 bg-white/5'
                      }`}
                    >
                      <GripVertical className="h-3.5 w-3.5 shrink-0 cursor-grab text-zinc-500" />
                      <button
                        type="button"
                        onClick={() => setActiveSlideIndex(idx)}
                        className="min-h-9 flex-1 truncate text-left font-medium text-zinc-200 hover:text-lime-300"
                      >
                        {idx + 1}. [{slide.type}] {slide.kicker ?? slide.id}
                      </button>
                      <button
                        type="button"
                        aria-label={t.moveUpLabel}
                        disabled={idx === 0}
                        onClick={() => reorderSlides(idx, idx - 1)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-25 lg:h-8 lg:w-8"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={t.moveDownLabel}
                        disabled={idx === project.slides.length - 1}
                        onClick={() => reorderSlides(idx, idx + 1)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-25 lg:h-8 lg:w-8"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      {project.slides.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSlide(idx)}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-red-400/10 hover:text-red-400 lg:h-8 lg:w-8"
                          aria-label={t.deleteSlide}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {project.slides[activeSlideIndex] && (
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    {t.editSlideLabel}
                  </label>
                  <SlideFormEditor
                    slide={project.slides[activeSlideIndex]}
                    durationLabel={t.durationLabel}
                    onChange={(next) => updateSlide(activeSlideIndex, next)}
                  />
                </div>
              )}

              <details className="space-y-2">
                <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-200">
                  {t.jsonLabel}
                </summary>
                <div className="mt-2 space-y-2">
                  <textarea
                    value={jsonText}
                    onChange={(e) => setJsonText(e.target.value)}
                    rows={8}
                    spellCheck={false}
                    className="w-full rounded-xl border border-white/10 bg-black/50 p-3 font-mono text-[11px] text-zinc-200 outline-none focus:border-lime-300/60"
                  />
                  <button
                    type="button"
                    onClick={handleApplyJson}
                    className="min-h-11 w-full rounded-xl bg-lime-300 py-2 text-xs font-bold text-black transition hover:bg-lime-200 lg:min-h-9"
                  >
                    {t.applyJson}
                  </button>
                </div>
              </details>
            </>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="space-y-1.5 rounded-2xl border border-white/10 bg-white/5 p-3">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  {t.safeZoneLabel}
                </label>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5 sm:gap-1">
                  {(
                    [
                      { id: 'off', label: t.safeZoneOff },
                      { id: 'universal', label: t.safeZoneUniversal },
                      { id: 'reels', label: 'Reels' },
                      { id: 'tiktok', label: 'TikTok' },
                      { id: 'shorts', label: 'Shorts' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSafeZoneMode(opt.id)}
                      className={`min-h-11 truncate rounded-lg border px-2 text-[11px] font-semibold transition lg:min-h-8 lg:px-1 lg:text-[10px] ${
                        safeZoneMode === opt.id
                          ? 'border-lime-300 bg-lime-300/15 text-lime-200'
                          : 'border-white/10 bg-black/30 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-zinc-400">{t.safeZoneWarning}</p>
              </div>

              <div className="space-y-1.5 rounded-2xl border border-white/10 bg-white/5 p-3">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  {t.exportAudioLabel}
                </label>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {(
                    [
                      { id: 'none', label: t.exportAudioNone },
                      { id: 'sfx', label: t.exportAudioSfx },
                      { id: 'file', label: t.exportAudioFile },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAudioMode(opt.id)}
                      className={`min-h-11 rounded-lg border px-2 text-[11px] font-semibold transition lg:min-h-9 ${
                        audioMode === opt.id
                          ? 'border-lime-300 bg-lime-300/15 text-lime-200'
                          : 'border-white/10 bg-black/30 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {audioMode === 'file' && (
                  <div className="pt-1">
                    <input
                      ref={audioInputRef}
                      type="file"
                      accept="audio/*"
                      onChange={(e) => {
                        setAudioFile(e.target.files?.[0] ?? null);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => audioInputRef.current?.click()}
                      className="min-h-11 w-full truncate rounded-lg border border-dashed border-white/20 bg-black/30 px-2.5 text-[11px] text-zinc-300 hover:border-lime-300/60 lg:min-h-9"
                    >
                      {audioFile ? audioFile.name : t.exportAudioPick}
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={toggleShareSafeMode}
                aria-pressed={shareSafeMode}
                className={`flex min-h-11 w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                  shareSafeMode
                    ? 'border-lime-300/60 bg-lime-300/15 text-lime-100'
                    : 'border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10'
                }`}
              >
                <span className="font-semibold">
                  {locale === 'tr' ? 'Paylaşım Gizliliği (Share-Safe)' : 'Share-Safe Privacy'}
                </span>
                <span className="text-[11px] font-bold">
                  {shareSafeMode ? (locale === 'tr' ? 'Açık' : 'On') : (locale === 'tr' ? 'Kapalı' : 'Off')}
                </span>
              </button>

              <button
                type="button"
                onClick={handleExportPack}
                className="flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-zinc-100 transition hover:bg-white/10"
              >
                <Package className="h-4 w-4" />
                <span>{t.exportPackButton}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyEmbed}
                className="flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-zinc-100 transition hover:bg-white/10"
              >
                <Code2 className="h-4 w-4" />
                <span>{t.copyEmbedButton}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadOgCard}
                className="flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-zinc-100 transition hover:bg-white/10"
              >
                <ImageIcon className="h-4 w-4" />
                <span>{t.ogCardButton}</span>
              </button>

              <button
                type="button"
                onClick={handleExportZip}
                disabled={zipLoading}
                className="flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-zinc-100 transition hover:bg-white/10 disabled:opacity-60"
              >
                {zipLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Archive className="h-4 w-4" />
                )}
                <span>{t.exportZipButton}</span>
              </button>

              <button
                type="button"
                onClick={handleExportPdf}
                disabled={zipLoading}
                className="flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-zinc-100 transition hover:bg-white/10 disabled:opacity-60"
              >
                <ImageIcon className="h-4 w-4" />
                <span>LinkedIn 4:5 PDF (QR)</span>
              </button>

              <button
                type="button"
                onClick={handleExportMp4}
                disabled={mp4Progress !== null}
                className="flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-zinc-100 transition hover:bg-white/10 disabled:opacity-60"
              >
                {mp4Progress !== null ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{t.mp4} %{mp4Progress}</span>
                  </>
                ) : (
                  <>
                    <Film className="h-4 w-4" />
                    <span>{t.mp4} (1080×1920 60fps)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-lime-300 py-2.5 text-xs font-bold text-black transition hover:bg-lime-200"
              >
                {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                <span>{copied ? t.copied : t.share}</span>
              </button>
            </div>
          )}
        </div>

        {error && <p className="mt-2 text-xs text-red-400">{error}</p>}

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1) as StepIndex)}
            className="min-h-11 flex-1 rounded-xl border border-white/10 bg-white/5 text-xs font-semibold text-zinc-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 lg:min-h-9"
          >
            {t.stepPrev}
          </button>
          <button
            type="button"
            disabled={step === 3}
            onClick={() => setStep((s) => Math.min(3, s + 1) as StepIndex)}
            className="min-h-11 flex-1 rounded-xl bg-white/15 text-xs font-semibold text-white transition hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-40 lg:min-h-9"
          >
            {t.stepNext}
          </button>
        </div>
    </>
  );

  return (
    <>
      {isDesktop ? (
        <aside
          aria-labelledby="quick-editor-title"
          data-testid="desktop-editor-panel"
          className="studio-chrome flex h-full min-h-0 w-[28rem] max-w-[46vw] shrink-0 flex-col border-l border-white/[0.08] bg-[#0c0c12] p-5 text-white xl:w-[32rem]"
        >
          {editorContent}
        </aside>
      ) : (
        <dialog
          ref={dialogRef}
          aria-labelledby="quick-editor-title"
          onClose={() => setEditorOpen(false)}
          onClick={(e) => {
            if (e.target === dialogRef.current) {
              setEditorOpen(false);
            }
          }}
          {...({ closedby: 'any' } as Record<string, string>)}
          className="quick-editor-dialog"
        >
          <div className="studio-chrome flex h-full min-h-0 w-full flex-col border-l border-white/10 bg-[#101018] p-4 text-white shadow-2xl sm:p-5">
            {editorContent}
          </div>
        </dialog>
      )}
    <QuickSourceModal
      mode={activeModal}
      onClose={() => setActiveModal(null)}
      onComplete={() => {
        setActiveModal(null);
        if (!isDesktop) {
          setEditorOpen(false);
        }
      }}
    />
    </>
  );
}
