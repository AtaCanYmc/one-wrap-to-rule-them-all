import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { toPng } from 'html-to-image';
import { Download, Check, Share2 } from 'lucide-react';
import type { SummarySlide as SummarySlideType } from '../../schema/wrap.schema';
import type { ThemeConfig } from '../../schema/themes';
import { TRANSLATIONS, type Locale } from '../../i18n/translations';
import { sanitizeSummarySlide } from '../../utils/shareSafe';

interface Props {
  slide: SummarySlideType;
  theme: ThemeConfig;
  locale?: Locale;
  shareSafe?: boolean;
}

interface CardPalette {
  id: string;
  label: string;
  bg: string;
  mesh0: string;
  mesh1: string;
  accent: string;
  textPrimary: string;
  textMuted: string;
  border: string;
  tileBg: string;
}

const CARD_PALETTES: Array<Omit<CardPalette, 'bg' | 'mesh0' | 'mesh1' | 'accent' | 'textPrimary' | 'textMuted' | 'border' | 'tileBg'> & Partial<CardPalette>> = [
  { id: 'theme', label: 'Theme' },
  {
    id: 'obsidian',
    label: 'Obsidian',
    bg: '#0b0c10',
    mesh0: '#6ee7b7',
    mesh1: '#38bdf8',
    accent: '#6ee7b7',
    textPrimary: '#f8fafc',
    textMuted: '#94a3b8',
    border: 'rgba(255,255,255,0.14)',
    tileBg: 'rgba(255,255,255,0.05)',
  },
  {
    id: 'sunset',
    label: 'Sunset',
    bg: '#1c1018',
    mesh0: '#fb7185',
    mesh1: '#fbbf24',
    accent: '#fbbf24',
    textPrimary: '#fff7ed',
    textMuted: '#fdba74',
    border: 'rgba(251,191,36,0.22)',
    tileBg: 'rgba(0,0,0,0.28)',
  },
  {
    id: 'ivory',
    label: 'Ivory',
    bg: '#f5f2eb',
    mesh0: '#f59e0b',
    mesh1: '#10b981',
    accent: '#0f172a',
    textPrimary: '#0f172a',
    textMuted: '#475569',
    border: 'rgba(15,23,42,0.14)',
    tileBg: 'rgba(15,23,42,0.06)',
  },
];

export function SummarySlide({ slide, theme, locale = 'tr', shareSafe = false }: Props) {
  const t = TRANSLATIONS[locale];
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [paletteId, setPaletteId] = useState<string>('theme');

  const displaySlide = shareSafe ? sanitizeSummarySlide(slide, locale) : slide;
  const selected = CARD_PALETTES.find((p) => p.id === paletteId);
  const cardColors = {
    bg: selected?.bg ?? theme.bgBase,
    mesh0: selected?.mesh0 ?? theme.meshColors[0],
    mesh1: selected?.mesh1 ?? theme.meshColors[1],
    accent: selected?.accent ?? theme.accent,
    textPrimary: selected?.textPrimary ?? theme.textPrimary,
    textMuted: selected?.textMuted ?? theme.textMuted,
    border: selected?.border ?? theme.cardBorder,
    tileBg: selected?.tileBg ?? 'rgba(0,0,0,0.25)',
  };

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const renderCardDataUrl = async (): Promise<string | null> => {
    if (!cardRef.current) return null;
    return toPng(cardRef.current, { pixelRatio: 2, cacheBust: true });
  };

  const safeFilename = () => {
    const safeId =
      displaySlide.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'summary';
    return `onewrap-${safeId}.png`;
  };

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!cardRef.current || downloading) return;

    setDownloading(true);
    try {
      const dataUrl = await renderCardDataUrl();
      if (!dataUrl) return;
      const link = document.createElement('a');
      link.download = safeFilename();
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

  const handleNativeShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!cardRef.current || sharing || !canNativeShare) return;

    setSharing(true);
    try {
      const dataUrl = await renderCardDataUrl();
      if (!dataUrl) return;
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], safeFilename(), { type: 'image/png' });
      if (navigator.canShare && !navigator.canShare({ files: [file] })) {
        const link = document.createElement('a');
        link.download = safeFilename();
        link.href = dataUrl;
        link.click();
        return;
      }
      await navigator.share({
        files: [file],
        title: displaySlide.title,
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      console.error('Native share failed:', err);
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="flex h-full flex-col justify-between px-6 pt-16 pb-5">
      <div
        ref={cardRef}
        className="my-auto flex flex-col justify-between rounded-3xl border p-5 shadow-2xl"
        style={{
          backgroundColor: cardColors.bg,
          backgroundImage: `radial-gradient(circle at 0% 0%, ${cardColors.mesh0}33, transparent 55%), radial-gradient(circle at 100% 100%, ${cardColors.mesh1}33, transparent 55%)`,
          borderColor: cardColors.border,
        }}
      >
        <div className="space-y-1.5">
          {displaySlide.kicker && (
            <span
              className="text-[10px] font-bold uppercase tracking-[0.22em]"
              style={{ color: cardColors.accent }}
            >
              {displaySlide.kicker}
            </span>
          )}
          <h2
            className={`min-w-0 text-2xl leading-tight [overflow-wrap:anywhere] ${theme.fontDisplay}`}
            style={{ color: cardColors.textPrimary }}
          >
            {displaySlide.title}
          </h2>
          <p className="text-xs font-medium" style={{ color: cardColors.textMuted }}>
            {displaySlide.handle}
          </p>
        </div>

        <div className="my-3.5 grid grid-cols-2 gap-2.5">
          {displaySlide.stats.map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + idx * 0.06 }}
              className="min-w-0 rounded-2xl border p-2.5"
              style={{
                backgroundColor: cardColors.tileBg,
                borderColor: cardColors.border,
              }}
            >
              <div
                className="truncate text-[11px] font-medium"
                style={{ color: cardColors.textMuted }}
              >
                {stat.label}
              </div>
              <div
                className={`mt-0.5 truncate text-base font-black sm:text-lg ${theme.fontDisplay}`}
                style={{ color: cardColors.textPrimary }}
              >
                {stat.value}
              </div>
            </motion.div>
          ))}
        </div>

        {displaySlide.footerNote && (
          <div
            className="border-t pt-3 text-[11px] font-medium"
            style={{ color: cardColors.textMuted, borderColor: cardColors.border }}
          >
            {displaySlide.footerNote}
          </div>
        )}
      </div>

      <div
        className="relative z-20 flex flex-col items-center gap-2.5"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2" role="group" aria-label="Card palette">
          {CARD_PALETTES.map((p) => {
            const swatchBg = p.bg ?? theme.bgBase;
            const swatchAccent = p.accent ?? theme.accent;
            const active = paletteId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-label={p.label}
                aria-pressed={active}
                onClick={(e) => {
                  e.stopPropagation();
                  setPaletteId(p.id);
                }}
                className={`h-6 w-6 rounded-full border-2 transition ${
                  active ? 'scale-110 border-white' : 'border-white/30 opacity-75 hover:opacity-100'
                }`}
                style={{
                  background: `linear-gradient(135deg, ${swatchBg} 55%, ${swatchAccent} 55%)`,
                }}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-xs font-bold shadow-lg transition active:scale-95 disabled:opacity-60"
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

          {canNativeShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              disabled={sharing}
              className="flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border border-white/20 bg-black/50 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md transition hover:bg-black/70 active:scale-95 disabled:opacity-60"
            >
              <Share2 className="h-4 w-4" />
              <span>{t.share}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
