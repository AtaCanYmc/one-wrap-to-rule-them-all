import { useState } from 'react';
import { Check, Share2, SlidersHorizontal, Sparkles } from 'lucide-react';
import { SAMPLE_WRAPS } from '../../data/sampleWraps';
import { THEME_LIST } from '../../schema/themes';
import type { ThemeId } from '../../schema/wrap.schema';
import { useWrapStore } from '../../store/useWrapStore';
import { copyShareUrl } from '../../utils/shareUrl';

export function TopBar() {
  const { project, selectSample, setTheme, setEditorOpen } = useWrapStore();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyShareUrl(project);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0d0d14]/90 px-4 py-3 backdrop-blur-md">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-lime-300 text-black">
          <Sparkles className="h-4 w-4" />
        </div>
        <div>
          <div className="text-sm font-bold tracking-tight text-white">OneWrap</div>
          <div className="text-[11px] text-zinc-400">{project.title}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Hazır Konsept Seç"
          value={SAMPLE_WRAPS.some((s) => s.id === project.id) ? project.id : ''}
          onChange={(e) => {
            if (e.target.value) selectSample(e.target.value);
          }}
          className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 outline-none focus:border-lime-300/60"
        >
          <option value="" disabled>
            Özel Proje
          </option>
          {SAMPLE_WRAPS.map((sample) => (
            <option key={sample.id} value={sample.id} className="bg-zinc-900">
              {sample.title}
            </option>
          ))}
        </select>

        <select
          aria-label="Tema Seç"
          value={project.themeId}
          onChange={(e) => setTheme(e.target.value as ThemeId)}
          className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 outline-none focus:border-lime-300/60"
        >
          {THEME_LIST.map((t) => (
            <option key={t.id} value={t.id} className="bg-zinc-900">
              {t.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-lime-300" />
              <span>Kopyalandı</span>
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5" />
              <span>Paylaş</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setEditorOpen(true)}
          className="flex items-center gap-1.5 rounded-xl bg-lime-300 px-3 py-1.5 text-xs font-bold text-black transition hover:bg-lime-200"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Düzenle</span>
        </button>
      </div>
    </header>
  );
}
