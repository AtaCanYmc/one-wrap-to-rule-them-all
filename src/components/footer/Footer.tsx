import { ArrowUpRight } from 'lucide-react';
import { resolveTheme } from '../../schema/themes';
import { useWrapStore } from '../../store/useWrapStore';
import { TRANSLATIONS } from '../../i18n/translations';

export function Footer() {
  const project = useWrapStore((s) => s.project);
  const locale = useWrapStore((s) => s.locale);
  const t = TRANSLATIONS[locale];

  const theme = resolveTheme(project.themeId, project.customTheme);
  const slideCount = project.slides.length;
  const totalSeconds = Math.round(
    project.slides.reduce((acc, slide) => acc + slide.durationMs, 0) / 1000
  );

  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--surface-chrome)] px-4 sm:px-6">
      <div className="mx-auto flex min-h-12 max-w-7xl items-center justify-between gap-4 py-2 text-[11px] text-[var(--text-muted)]">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: theme.accent }}
          />
          <span className="shrink-0 font-semibold tracking-tight text-[var(--text-primary)]">OneWrap</span>
          <span aria-hidden="true" className="h-3 w-px shrink-0 bg-[var(--border-subtle)]" />
          <span className="shrink-0 font-mono tabular-nums text-[var(--text-muted)]">
            {slideCount} · {totalSeconds}s
          </span>
          <span aria-hidden="true" className="hidden h-3 w-px shrink-0 bg-[var(--border-subtle)] sm:inline-block" />
          <span className="hidden truncate text-[var(--text-muted)] sm:inline">{t.footerLocalOnly}</span>
        </div>

        <a
          href="https://github.com/AtaCanYmc/one-wrap-to-rule-them-all"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] active:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 md:min-h-8"
        >
          <span>GitHub</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
}
