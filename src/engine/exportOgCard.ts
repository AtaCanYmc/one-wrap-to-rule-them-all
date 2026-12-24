import type { Locale } from '../i18n/types';
import { resolveTheme } from '../schema/themes';
import type { WrapProject } from '../schema/wrap.schema';

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function extractHighlights(
  project: WrapProject,
  locale: Locale = 'tr'
): Array<{ label: string; value: string }> {
  const summary = project.slides.find((s) => s.type === 'summary');
  if (summary && summary.type === 'summary') {
    return summary.stats.slice(0, 3);
  }

  const items: Array<{ label: string; value: string }> = [];
  for (const slide of project.slides) {
    if (slide.type === 'big-stat') {
      items.push({ label: slide.unit, value: slide.value.toLocaleString(locale) });
    } else if (slide.type === 'comparison') {
      items.push({ label: slide.afterLabel, value: slide.deltaLabel });
    }
    if (items.length >= 3) break;
  }
  return items;
}

export async function exportProjectToOgPng(project: WrapProject, locale?: Locale): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = OG_WIDTH;
  canvas.height = OG_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D bağlamı oluşturulamadı.');
  }

  const theme = resolveTheme(project.themeId, project.customTheme);

  ctx.fillStyle = theme.bgBase;
  ctx.fillRect(0, 0, OG_WIDTH, OG_HEIGHT);

  const g1 = ctx.createRadialGradient(160, 120, 0, 160, 120, 360);
  g1.addColorStop(0, `${theme.meshColors[0]}33`);
  g1.addColorStop(1, 'transparent');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, OG_WIDTH, OG_HEIGHT);

  const g2 = ctx.createRadialGradient(1040, 520, 0, 1040, 520, 380);
  g2.addColorStop(0, `${theme.meshColors[1]}33`);
  g2.addColorStop(1, 'transparent');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, OG_WIDTH, OG_HEIGHT);

  const padX = 88;
  let brandX = padX;

  if (project.brandKit?.logoUrl) {
    const logo = await loadImage(project.brandKit.logoUrl);
    if (logo) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(padX, 76, 56, 56, 14);
      ctx.clip();
      ctx.drawImage(logo, padX, 76, 56, 56);
      ctx.restore();
      brandX += 72;
    }
  }

  ctx.fillStyle = theme.accent;
  ctx.font = '800 26px system-ui, -apple-system, sans-serif';
  ctx.fillText((project.brandKit?.name || 'OneWrap').toUpperCase(), brandX, 113);

  ctx.fillStyle = theme.textPrimary;
  ctx.font = '900 62px system-ui, -apple-system, sans-serif';
  const words = project.title.split(/\s+/);
  let line = '';
  let y = 230;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > OG_WIDTH - padX * 2 && line) {
      ctx.fillText(line, padX, y);
      line = word;
      y += 74;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, padX, y);
  }

  const highlights = extractHighlights(project, locale);
  if (highlights.length > 0) {
    const gap = 24;
    const cardW = (OG_WIDTH - padX * 2 - gap * (highlights.length - 1)) / highlights.length;
    const cardY = 390;

    highlights.forEach((item, idx) => {
      const cx = padX + idx * (cardW + gap);
      ctx.fillStyle = theme.cardBg;
      ctx.strokeStyle = theme.cardBorder;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx, cardY, cardW, 152, 24);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = theme.textMuted;
      ctx.font = '600 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(item.label.slice(0, 22), cx + 24, cardY + 52);

      ctx.fillStyle = theme.accent;
      ctx.font = '900 40px system-ui, -apple-system, sans-serif';
      ctx.fillText(item.value.slice(0, 16), cx + 24, cardY + 110);
    });
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('OG PNG oluşturulamadı.'));
    }, 'image/png');
  });
}
