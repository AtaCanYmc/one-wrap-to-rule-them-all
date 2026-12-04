import { Github, SlidersHorizontal } from 'lucide-react';
import { useWrapStore } from '../../store/useWrapStore';
import { TRANSLATIONS } from '../../i18n/translations';

export function Footer() {
  const locale = useWrapStore((s) => s.locale);
  const setEditorOpen = useWrapStore((s) => s.setEditorOpen);
  const t = TRANSLATIONS[locale];

  return (
    <footer className="border-t border-white/10 bg-[#08080c]/95 px-4 py-4 text-xs text-zinc-400 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="font-semibold tracking-tight text-white">OneWrap</span>
          <span aria-hidden="true" className="text-zinc-600">
            ·
          </span>
          <span className="text-zinc-400">{t.seoDescription}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-1.5 text-[11px] text-zinc-500 sm:inline-flex">
            <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
              ←
            </kbd>
            <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
              →
            </kbd>
            <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
              Space
            </kbd>
            <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
              R
            </kbd>
          </div>

          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 text-xs font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 md:min-h-8"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.edit}</span>
          </button>

          <a
            href="https://github.com/AtaCanYmc/one-wrap-to-rule-them-all"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 text-xs font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 md:min-h-8"
          >
            <Github className="h-3.5 w-3.5" aria-hidden="true" />
            <span>GitHub</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
