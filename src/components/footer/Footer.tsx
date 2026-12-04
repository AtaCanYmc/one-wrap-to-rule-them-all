import { ArrowUpRight } from 'lucide-react';
import { resolveTheme } from '../../schema/themes';
import { useWrapStore } from '../../store/useWrapStore';
import { TRANSLATIONS } from '../../i18n/translations';

export function Footer() {
  const project = useWrapStore((s) => s.project);
  const locale = useWrapStore((s) => s.locale);
  const safeZoneMode = useWrapStore((s) => s.safeZoneMode);
  const t = TRANSLATIONS[locale];

  const theme = resolveTheme(project.themeId, project.customTheme);
  const slideCount = project.slides.length;
  const totalSeconds = Math.round(
    project.slides.reduce((acc, slide) => acc + slide.durationMs, 0) / 1000
  );

  return (
    <footer className="border-t border-white/[0.08] bg-[#0a0a10] px-4 sm:px-6">
      <div className="mx-auto flex min-h-12 max-w-7xl items-center justify-between gap-4 py-2 text-[11px] text-zinc-400">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: theme.accent }}
          />
          <span className="shrink-0 font-semibold tracking-tight text-zinc-100">OneWrap</span>
          <span aria-hidden="true" className="h-3 w-px shrink-0 bg-white/10" />
          <span className="shrink-0 font-mono tabular-nums text-zinc-400">
            {slideCount} · {totalSeconds}s
          </span>
          <span aria-hidden="true" className="hidden h-3 w-px shrink-0 bg-white/10 sm:inline-block" />
          <span className="hidden truncate text-zinc-500 sm:inline">{t.footerLocalOnly}</span>
        </div>

        <div
          aria-hidden="true"
          className="hidden items-center gap-1.5 font-mono text-[10px] text-zinc-500 lg:flex"
        >
          <kbd className="rounded border border-white/10 px-1.5 py-0.5 text-zinc-400">←</kbd>
          <kbd className="rounded border border-white/10 px-1.5 py-0.5 text-zinc-400">→</kbd>
          <span className="text-zinc-700">·</span>
          <kbd className="rounded border border-white/10 px-1.5 py-0.5 text-zinc-400">Space</kbd>
          <span className="text-zinc-700">·</span>
          <kbd className="rounded border border-white/10 px-1.5 py-0.5 text-zinc-400">R</kbd>
          <span className="text-zinc-700">·</span>
          <kbd
            className={`rounded border px-1.5 py-0.5 transition-colors ${
              safeZoneMode !== 'off'
                ? 'border-white/25 text-zinc-200'
                : 'border-white/10 text-zinc-400'
            }`}
          >
            G
          </kbd>
        </div>

        <a
          href="https://github.com/AtaCanYmc/one-wrap-to-rule-them-all"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap font-medium text-zinc-400 transition-colors hover:text-white active:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 md:min-h-8"
        >
          <span>GitHub</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
}
