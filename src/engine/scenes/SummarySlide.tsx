import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import { Download, Check } from 'lucide-react';
import type { SummarySlide as SummarySlideType } from '../../schema/wrap.schema';
import type { ThemeConfig } from '../../schema/themes';
import { TRANSLATIONS, type Locale } from '../../i18n/translations';

interface Props {
  slide: SummarySlideType;
  theme: ThemeConfig;
  locale?: Locale;
}

export function SummarySlide({ slide, theme, locale = 'tr' }: Props) {
  const t = TRANSLATIONS[locale];
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!cardRef.current || downloading) return;

    setDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2,
        cacheBust: true,
      });
      const safeId =
        slide.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'summary';
      const link = document.createElement('a');
      link.download = `onewrap-${safeId}.png`;
      link.href = dataUrl;
      link.click();
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2000);
    } catch (err) {
      console.error('PNG export failed:', err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex h-full flex-col justify-between px-6 py-12">
      <div
        ref={cardRef}
        className="my-auto flex flex-col justify-between rounded-3xl border p-6 shadow-2xl"
        style={{
          backgroundColor: theme.bgBase,
          backgroundImage: `radial-gradient(circle at 0% 0%, ${theme.meshColors[0]}33, transparent 55%), radial-gradient(circle at 100% 100%, ${theme.meshColors[1]}33, transparent 55%)`,
          borderColor: theme.cardBorder,
        }}
      >
        <div className="space-y-1.5">
          {slide.kicker && (
            <span
              className="text-[10px] font-bold uppercase tracking-[0.22em]"
              style={{ color: theme.accent }}
            >
              {slide.kicker}
            </span>
          )}
          <h2
            className={`min-w-0 text-2xl leading-tight [overflow-wrap:anywhere] ${theme.fontDisplay}`}
            style={{ color: theme.textPrimary }}
          >
            {slide.title}
          </h2>
          <p className="text-xs font-medium" style={{ color: theme.textMuted }}>
            {slide.handle}
          </p>
        </div>

        <div className="my-6 grid grid-cols-2 gap-3">
          {slide.stats.map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + idx * 0.06 }}
              className="rounded-2xl border border-white/10 bg-black/25 p-3.5"
            >
              <div
                className="text-[11px] font-medium"
                style={{ color: theme.textMuted }}
              >
                {stat.label}
              </div>
              <div
                className={`mt-1 text-lg font-black ${theme.fontDisplay}`}
                style={{ color: theme.textPrimary }}
              >
                {stat.value}
              </div>
            </motion.div>
          ))}
        </div>

        {slide.footerNote && (
          <div
            className="border-t border-white/10 pt-3 text-[11px] font-medium"
            style={{ color: theme.textMuted }}
          >
            {slide.footerNote}
          </div>
        )}
      </div>

      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={handleDownload}
        disabled={downloading}
        className="relative z-20 mx-auto flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-xs font-bold shadow-lg transition active:scale-95 disabled:opacity-60"
        style={{
          backgroundColor: theme.accent,
          color: theme.accentText,
        }}
      >
        {downloaded ? (
          <>
            <Check className="h-4 w-4" />
            <span>{t.downloaded}</span>
          </>
        ) : (
          <>
            <Download className="h-4 w-4" />
            <span>{downloading ? t.preparing : t.downloadPng}</span>
          </>
        )}
      </button>
    </div>
  );
}
