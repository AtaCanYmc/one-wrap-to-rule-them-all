import { useEffect, useRef, useState } from 'react';
import { Plus, Sparkles, Trash2, X } from 'lucide-react';
import { SAMPLE_WRAPS } from '../../data/sampleWraps';
import { THEME_LIST } from '../../schema/themes';
import { WrapProjectSchema, type Slide } from '../../schema/wrap.schema';
import { useWrapStore } from '../../store/useWrapStore';
import { generateWrapFromPrompt } from '../../utils/promptToWrap';

export function QuickEditorDrawer() {
  const {
    project,
    isEditorOpen,
    setEditorOpen,
    setProject,
    selectSample,
    setTheme,
    addSlide,
    removeSlide,
    setActiveSlideIndex,
  } = useWrapStore();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [jsonText, setJsonText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [promptText, setPromptText] = useState('');
  const [promptLoading, setPromptLoading] = useState(false);
  const [promptStatus, setPromptStatus] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isEditorOpen) {
      setJsonText(JSON.stringify(project, null, 2));
      setError(null);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isEditorOpen, project]);

  const handleApplyJson = () => {
    try {
      const parsed = JSON.parse(jsonText);
      const result = WrapProjectSchema.safeParse(parsed);
      if (!result.success) {
        setError(result.error.issues[0]?.message ?? 'Şema doğrulama hatası');
        return;
      }
      setProject(result.data);
      setError(null);
    } catch {
      setError('Geçersiz JSON sözdizimi');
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

  const handleGenerateFromPrompt = async () => {
    setPromptLoading(true);
    setPromptStatus(null);
    setError(null);
    try {
      const res = await generateWrapFromPrompt(promptText, project.themeId);
      setProject(res.project);
      setPromptStatus(
        res.source === 'remote'
          ? 'LLM endpoint üzerinden oluşturuldu.'
          : 'Yerel ayrıştırıcı ile oluşturuldu.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Metin dönüştürülemedi.');
    } finally {
      setPromptLoading(false);
    }
  };

  return (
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
      <div className="flex h-full w-full flex-col border-l border-white/10 bg-[#101018] p-5 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h2 id="quick-editor-title" className="text-base font-bold">
            Hızlı Düzenleyici
          </h2>
          <button
            type="button"
            aria-label="Düzenleyiciyi kapat"
            onClick={() => setEditorOpen(false)}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white sm:h-9 sm:w-9"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-5 overflow-y-auto pr-1">
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Metinden Oluştur (AI)
            </label>
            <textarea
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              rows={3}
              placeholder="Örn: 2026'da 420 bardak kahve içtim, geçen yıla göre %35 daha fazla kod yazdım, 3 şehir gezdim."
              className="w-full rounded-xl border border-white/10 bg-black/50 p-3 text-xs text-zinc-200 outline-none focus:border-lime-300/60"
            />
            <button
              type="button"
              onClick={handleGenerateFromPrompt}
              disabled={promptLoading}
              className="flex min-h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-lime-300/40 bg-lime-300/15 py-2 text-xs font-bold text-lime-200 transition hover:bg-lime-300/25 disabled:opacity-60 sm:min-h-9"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{promptLoading ? 'Oluşturuluyor...' : 'Metinden Wrap Üret'}</span>
            </button>
            {promptStatus && <p className="text-[11px] text-lime-300">{promptStatus}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Hazır Şablonlar
            </label>
            <div className="grid grid-cols-1 gap-2">
              {SAMPLE_WRAPS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => selectSample(s.id)}
                  className={`min-h-11 rounded-xl border px-3 py-2 text-left text-xs font-medium transition sm:min-h-9 ${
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

          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Tema
            </label>
            <div className="grid grid-cols-2 gap-2">
              {THEME_LIST.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={`min-h-11 rounded-xl border px-3 py-2 text-left text-xs font-medium transition sm:min-h-9 ${
                    project.themeId === t.id
                      ? 'border-lime-300 bg-lime-300/10 text-lime-200'
                      : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Slaytlar ({project.slides.length})
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleAddComparisonSlide}
                  className="flex min-h-11 items-center gap-1 whitespace-nowrap rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20 sm:min-h-8"
                >
                  <Plus className="h-3 w-3" />
                  <span>Kıyas Ekle</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddStatSlide}
                  className="flex min-h-11 items-center gap-1 whitespace-nowrap rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20 sm:min-h-8"
                >
                  <Plus className="h-3 w-3" />
                  <span>İstatistik Ekle</span>
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              {project.slides.map((slide, idx) => (
                <div
                  key={slide.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setActiveSlideIndex(idx)}
                    className="min-h-9 flex-1 truncate text-left font-medium text-zinc-200 hover:text-lime-300"
                  >
                    {idx + 1}. [{slide.type}] {slide.kicker ?? slide.id}
                  </button>
                  {project.slides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSlide(idx)}
                      className="ml-2 flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:text-red-400"
                      aria-label="Slaytı sil"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Proje JSON
            </label>
            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              rows={12}
              spellCheck={false}
              className="w-full rounded-xl border border-white/10 bg-black/50 p-3 font-mono text-[11px] text-zinc-200 outline-none focus:border-lime-300/60"
            />
            {error && <p className="text-xs text-red-400">{error}</p>}
            <button
              type="button"
              onClick={handleApplyJson}
              className="min-h-11 w-full whitespace-nowrap rounded-xl bg-lime-300 py-2 text-xs font-bold text-black transition hover:bg-lime-200 sm:min-h-9"
            >
              JSON Değişikliklerini Uygula
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
