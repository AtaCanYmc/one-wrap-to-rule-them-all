import { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { SAMPLE_WRAPS } from '../../data/sampleWraps';
import { THEME_LIST } from '../../schema/themes';
import { WrapProjectSchema, type Slide } from '../../schema/wrap.schema';
import { useWrapStore } from '../../store/useWrapStore';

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

  const [jsonText, setJsonText] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isEditorOpen) {
      setJsonText(JSON.stringify(project, null, 2));
      setError(null);
    }
  }, [isEditorOpen, project]);

  useEffect(() => {
    if (!isEditorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditorOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isEditorOpen, setEditorOpen]);

  if (!isEditorOpen) return null;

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

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#101018] p-5 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h2 className="text-base font-bold">Hızlı Düzenleyici</h2>
          <button
            type="button"
            onClick={() => setEditorOpen(false)}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-5 overflow-y-auto pr-1">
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
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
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
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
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
              <button
                type="button"
                onClick={handleAddStatSlide}
                className="flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
              >
                <Plus className="h-3 w-3" />
                <span>İstatistik Ekle</span>
              </button>
            </div>
            <div className="space-y-1.5">
              {project.slides.map((slide, idx) => (
                <div
                  key={slide.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setActiveSlideIndex(idx)}
                    className="flex-1 truncate text-left font-medium text-zinc-200 hover:text-lime-300"
                  >
                    {idx + 1}. [{slide.type}] {slide.kicker ?? slide.id}
                  </button>
                  {project.slides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSlide(idx)}
                      className="ml-2 text-zinc-400 hover:text-red-400"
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
              className="w-full rounded-xl bg-lime-300 py-2 text-xs font-bold text-black transition hover:bg-lime-200"
            >
              JSON Değişikliklerini Uygula
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
