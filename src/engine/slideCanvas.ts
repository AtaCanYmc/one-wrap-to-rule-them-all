import type { Locale } from '../i18n/types';
import type { ThemeConfig } from '../schema/themes';
import type { Slide, WrapProject } from '../schema/wrap.schema';
import {
  computeHeatmapLayout,
  computeSparklineLayout,
  HEATMAP_LEVEL_ALPHAS,
} from './charts/chartGeometry';

export const SLIDE_WIDTH = 1080;
export const SLIDE_HEIGHT = 1920;

export type Canvas2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

function easeOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function drawWrappedText(
  ctx: Canvas2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let currY = y;

  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = word;
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

function drawRoundedRect(ctx: Canvas2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

function drawBackground(ctx: Canvas2D, theme: ThemeConfig, slideIndex: number, t: number) {
  ctx.fillStyle = theme.bgBase;
  ctx.fillRect(0, 0, SLIDE_WIDTH, SLIDE_HEIGHT);

  const [c1, c2, c3] = theme.meshColors;
  const drift = Math.sin(t * Math.PI * 2 + slideIndex) * 80;

  const blobs: Array<[number, number, number, string]> = [
    [220 + drift, 280, 520, c1],
    [SLIDE_WIDTH - 180 - drift, SLIDE_HEIGHT * 0.48, 540, c2],
    [SLIDE_WIDTH * 0.4, SLIDE_HEIGHT - 220 + drift * 0.5, 480, c3],
  ];

  for (const [bx, by, radius, color] of blobs) {
    const grad = ctx.createRadialGradient(bx, by, 0, bx, by, radius);
    grad.addColorStop(0, `${color}55`);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, SLIDE_WIDTH, SLIDE_HEIGHT);
  }
}

function drawProgressBars(
  ctx: Canvas2D,
  total: number,
  activeIdx: number,
  progress: number,
  accent: string
) {
  const padX = 56;
  const gap = 14;
  const barW = (SLIDE_WIDTH - padX * 2 - gap * (total - 1)) / total;
  const barY = 56;
  const barH = 8;

  for (let i = 0; i < total; i++) {
    const x = padX + i * (barW + gap);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    drawRoundedRect(ctx, x, barY, barW, barH, 4);
    ctx.fill();

    const fill = i < activeIdx ? 1 : i === activeIdx ? progress : 0;
    if (fill > 0) {
      ctx.fillStyle = accent;
      drawRoundedRect(ctx, x, barY, Math.max(8, barW * fill), barH, 4);
      ctx.fill();
    }
  }
}

function drawSlide(ctx: Canvas2D, slide: Slide, theme: ThemeConfig, t: number, locale: Locale) {
  const padX = 88;
  const maxW = SLIDE_WIDTH - padX * 2;
  const enter = easeOutCubic(Math.min(1, t * 2.8));

  ctx.save();
  ctx.globalAlpha = enter;
  ctx.translate(0, (1 - enter) * 32);

  if (slide.kicker) {
    ctx.fillStyle = theme.textMuted;
    ctx.font = '700 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(slide.kicker.toUpperCase(), padX, 170);
  }

  switch (slide.type) {
    case 'hero': {
      ctx.fillStyle = theme.accent;
      drawRoundedRect(ctx, SLIDE_WIDTH - padX - 240, 134, 240, 52, 26);
      ctx.fill();
      ctx.fillStyle = theme.accentText;
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(slide.badge.slice(0, 18), SLIDE_WIDTH - padX - 120, 168);
      ctx.textAlign = 'left';

      ctx.fillStyle = theme.textPrimary;
      ctx.font = '900 84px system-ui, -apple-system, sans-serif';
      const nextY = drawWrappedText(ctx, slide.title, padX, 720, maxW, 96);

      ctx.fillStyle = theme.textMuted;
      ctx.font = '500 36px system-ui, -apple-system, sans-serif';
      drawWrappedText(ctx, slide.subtitle, padX, nextY + 36, maxW, 52);
      break;
    }

    case 'big-stat': {
      const animatedVal = Math.round(slide.value * easeOutCubic(Math.min(1, t * 2.2)));
      ctx.fillStyle = theme.accent;
      ctx.font = '900 156px system-ui, -apple-system, sans-serif';
      ctx.fillText(animatedVal.toLocaleString(locale), padX, 780);

      ctx.fillStyle = theme.textPrimary;
      ctx.font = '800 48px system-ui, -apple-system, sans-serif';
      ctx.fillText(slide.unit.toUpperCase(), padX, 860);

      ctx.font = '600 42px system-ui, -apple-system, sans-serif';
      drawWrappedText(ctx, slide.label, padX, 950, maxW, 58);

      if (slide.comparison) {
        ctx.fillStyle = theme.cardBg;
        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, padX, 1520, maxW, 180, 32);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = theme.textMuted;
        ctx.font = '500 30px system-ui, -apple-system, sans-serif';
        drawWrappedText(ctx, slide.comparison, padX + 36, 1590, maxW - 72, 44);
      }
      break;
    }

    case 'top-list': {
      ctx.fillStyle = theme.textPrimary;
      ctx.font = '900 60px system-ui, -apple-system, sans-serif';
      let y = drawWrappedText(ctx, slide.title, padX, 270, maxW, 74) + 56;

      for (const item of slide.items) {
        ctx.fillStyle = theme.cardBg;
        ctx.strokeStyle = theme.cardBorder;
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, padX, y, maxW, 156, 28);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = item.rank === 1 ? theme.accent : 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.arc(padX + 56, y + 78, 32, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = item.rank === 1 ? theme.accentText : theme.textPrimary;
        ctx.font = '900 28px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(item.rank), padX + 56, y + 88);
        ctx.textAlign = 'left';

        ctx.fillStyle = theme.textPrimary;
        ctx.font = '700 34px system-ui, -apple-system, sans-serif';
        ctx.fillText(item.title.slice(0, 26), padX + 112, y + 72);

        if (item.subtext) {
          ctx.fillStyle = theme.textMuted;
          ctx.font = '500 24px system-ui, -apple-system, sans-serif';
          ctx.fillText(item.subtext.slice(0, 36), padX + 112, y + 112);
        }

        ctx.fillStyle = theme.accent;
        ctx.font = '800 32px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(item.metric, SLIDE_WIDTH - padX - 36, y + 88);
        ctx.textAlign = 'left';

        y += 184;
      }
      break;
    }

    case 'persona': {
      ctx.fillStyle = theme.accent;
      drawRoundedRect(ctx, padX, 560, 340, 60, 20);
      ctx.fill();
      ctx.fillStyle = theme.accentText;
      ctx.font = '900 24px system-ui, -apple-system, sans-serif';
      ctx.fillText(slide.archetype.slice(0, 22), padX + 24, 599);

      if (slide.code) {
        ctx.fillStyle = theme.cardBg;
        ctx.strokeStyle = theme.cardBorder;
        drawRoundedRect(ctx, padX + 360, 560, 150, 60, 20);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = theme.textPrimary;
        ctx.font = '900 24px ui-monospace, monospace';
        ctx.fillText(slide.code, padX + 388, 599);
      }

      ctx.fillStyle = theme.textPrimary;
      ctx.font = '900 76px system-ui, -apple-system, sans-serif';
      const nextY = drawWrappedText(ctx, slide.title, padX, 710, maxW, 88);

      ctx.fillStyle = theme.textMuted;
      ctx.font = '500 34px system-ui, -apple-system, sans-serif';
      const descEndY = drawWrappedText(ctx, slide.description, padX, nextY + 32, maxW, 48);

      let barY = Math.max(descEndY + 48, 1080);
      if (slide.traitScores && slide.traitScores.length > 0) {
        for (const item of slide.traitScores) {
          ctx.fillStyle = theme.textPrimary;
          ctx.font = '700 26px system-ui, -apple-system, sans-serif';
          ctx.fillText(item.label, padX, barY);
          const pctLabel = `${Math.round(item.score)}%`;
          ctx.fillStyle = theme.accent;
          const pctW = ctx.measureText(pctLabel).width;
          ctx.fillText(pctLabel, SLIDE_WIDTH - padX - pctW, barY);

          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          drawRoundedRect(ctx, padX, barY + 14, maxW, 14, 7);
          ctx.fill();
          ctx.fillStyle = theme.accent;
          drawRoundedRect(ctx, padX, barY + 14, Math.max(20, maxW * (item.score / 100)), 14, 7);
          ctx.fill();
          barY += 68;
        }
      }

      let chipX = padX;
      let chipY = Math.max(1480, barY + 24);
      ctx.font = '600 26px system-ui, -apple-system, sans-serif';
      for (const trait of slide.traits) {
        const w = ctx.measureText(trait).width + 48;
        if (chipX + w > SLIDE_WIDTH - padX) {
          chipX = padX;
          chipY += 76;
        }
        ctx.fillStyle = theme.cardBg;
        ctx.strokeStyle = theme.cardBorder;
        drawRoundedRect(ctx, chipX, chipY, w, 58, 29);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = theme.textPrimary;
        ctx.fillText(trait, chipX + 24, chipY + 38);
        chipX += w + 16;
      }
      break;
    }

    case 'comparison': {
      ctx.fillStyle = theme.accent;
      drawRoundedRect(ctx, SLIDE_WIDTH - padX - 200, 134, 200, 52, 26);
      ctx.fill();
      ctx.fillStyle = theme.accentText;
      ctx.font = '900 26px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(slide.deltaLabel, SLIDE_WIDTH - padX - 100, 169);
      ctx.textAlign = 'left';

      ctx.fillStyle = theme.textPrimary;
      ctx.font = '900 62px system-ui, -apple-system, sans-serif';
      drawWrappedText(ctx, slide.title, padX, 280, maxW, 76);

      const bars = [
        { label: slide.beforeLabel, value: slide.beforeValue, pct: slide.beforePercent, after: false },
        { label: slide.afterLabel, value: slide.afterValue, pct: slide.afterPercent, after: true },
      ];
      let by = 680;
      const barFill = easeOutCubic(Math.min(1, t * 2));
      for (const b of bars) {
        ctx.fillStyle = theme.cardBg;
        ctx.strokeStyle = b.after ? theme.accent : theme.cardBorder;
        ctx.lineWidth = 3;
        drawRoundedRect(ctx, padX, by, maxW, 230, 32);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = theme.textMuted;
        ctx.font = '700 28px system-ui, -apple-system, sans-serif';
        ctx.fillText(b.label.toUpperCase(), padX + 40, by + 72);

        ctx.fillStyle = b.after ? theme.accent : theme.textPrimary;
        ctx.font = '900 48px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(b.value, SLIDE_WIDTH - padX - 40, by + 78);
        ctx.textAlign = 'left';

        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        drawRoundedRect(ctx, padX + 40, by + 136, maxW - 80, 28, 14);
        ctx.fill();

        ctx.fillStyle = b.after ? theme.accent : theme.textMuted;
        const w = Math.max(20, (maxW - 80) * (b.pct / 100) * barFill);
        drawRoundedRect(ctx, padX + 40, by + 136, w, 28, 14);
        ctx.fill();

        by += 276;
      }

      if (slide.footnote) {
        ctx.fillStyle = theme.cardBg;
        ctx.strokeStyle = theme.cardBorder;
        drawRoundedRect(ctx, padX, 1520, maxW, 150, 28);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = theme.textMuted;
        ctx.font = '500 28px system-ui, -apple-system, sans-serif';
        drawWrappedText(ctx, slide.footnote, padX + 36, 1585, maxW - 72, 42);
      }
      break;
    }

    case 'summary': {
      ctx.fillStyle = theme.cardBg;
      ctx.strokeStyle = theme.cardBorder;
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, padX, 420, maxW, 980, 44);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = theme.textPrimary;
      ctx.font = '900 58px system-ui, -apple-system, sans-serif';
      const nextY = drawWrappedText(ctx, slide.title, padX + 48, 520, maxW - 96, 70);

      ctx.fillStyle = theme.textMuted;
      ctx.font = '600 28px system-ui, -apple-system, sans-serif';
      ctx.fillText(slide.handle, padX + 48, nextY + 20);

      const cellW = (maxW - 96 - 28) / 2;
      slide.stats.forEach((st, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = padX + 48 + col * (cellW + 28);
        const cy = 720 + row * 210;

        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        drawRoundedRect(ctx, cx, cy, cellW, 176, 28);
        ctx.fill();

        ctx.fillStyle = theme.textMuted;
        ctx.font = '500 24px system-ui, -apple-system, sans-serif';
        ctx.fillText(st.label, cx + 28, cy + 56);

        ctx.fillStyle = theme.textPrimary;
        ctx.font = '900 42px system-ui, -apple-system, sans-serif';
        ctx.fillText(st.value, cx + 28, cy + 120);
      });

      if (slide.footerNote) {
        ctx.fillStyle = theme.textMuted;
        ctx.font = '500 24px system-ui, -apple-system, sans-serif';
        ctx.fillText(slide.footerNote, padX + 48, 1348);
      }
      break;
    }

    case 'heatmap': {
      ctx.fillStyle = theme.textPrimary;
      ctx.font = '900 62px system-ui, -apple-system, sans-serif';
      const nextY = drawWrappedText(ctx, slide.title, padX, 270, maxW, 74);

      if (slide.subtitle) {
        ctx.fillStyle = theme.textMuted;
        ctx.font = '500 30px system-ui, -apple-system, sans-serif';
        drawWrappedText(ctx, slide.subtitle, padX, nextY + 18, maxW, 42);
      }

      const cardY = 540;
      const cardH = 680;
      ctx.fillStyle = theme.cardBg;
      ctx.strokeStyle = theme.cardBorder;
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, padX, cardY, maxW, cardH, 36);
      ctx.fill();
      ctx.stroke();

      const layout = computeHeatmapLayout(slide.columns, slide.rows, slide.levels, {
        x: padX + 36,
        y: cardY + 40,
        width: maxW - 72,
        height: 460,
      });

      for (const cell of layout.cells) {
        const reveal = Math.min(1, Math.max(0, (t * 2.2 - cell.revealOrder * 0.9) / 0.3));
        if (reveal <= 0) continue;

        ctx.save();
        ctx.globalAlpha = enter * reveal * (cell.level === 0 ? 1 : HEATMAP_LEVEL_ALPHAS[cell.level]);
        ctx.fillStyle = cell.level === 0 ? 'rgba(255,255,255,0.06)' : theme.accent;
        drawRoundedRect(ctx, cell.x, cell.y, cell.size, cell.size, cell.radius);
        ctx.fill();
        ctx.restore();
      }

      if (slide.peakCell) {
        const peak = layout.cells.find((c) => c.index === slide.peakCell?.index);
        if (peak) {
          ctx.strokeStyle = theme.textPrimary;
          ctx.lineWidth = 3;
          drawRoundedRect(ctx, peak.x - 3, peak.y - 3, peak.size + 6, peak.size + 6, peak.radius + 2);
          ctx.stroke();
        }
        ctx.fillStyle = theme.accent;
        drawRoundedRect(ctx, SLIDE_WIDTH / 2 - 210, cardY + 528, 420, 48, 24);
        ctx.fill();
        ctx.fillStyle = theme.accentText;
        ctx.font = '800 22px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(slide.peakCell.label.slice(0, 34), SLIDE_WIDTH / 2, cardY + 559);
        ctx.textAlign = 'left';
      }

      ctx.fillStyle = theme.textMuted;
      ctx.font = '600 22px system-ui, -apple-system, sans-serif';
      ctx.fillText(slide.legendLow, padX + 40, cardY + 636);
      ctx.textAlign = 'right';
      ctx.fillText(slide.legendHigh, SLIDE_WIDTH - padX - 40, cardY + 636);
      ctx.textAlign = 'left';

      if (slide.footnote) {
        ctx.fillStyle = theme.textMuted;
        ctx.font = '500 26px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(slide.footnote.slice(0, 60), SLIDE_WIDTH / 2, 1340);
        ctx.textAlign = 'left';
      }
      break;
    }

    case 'sparkline': {
      ctx.fillStyle = theme.textPrimary;
      ctx.font = '900 62px system-ui, -apple-system, sans-serif';
      drawWrappedText(ctx, slide.title, padX, 270, maxW, 74);

      const cardY = 540;
      const cardH = 660;
      ctx.fillStyle = theme.cardBg;
      ctx.strokeStyle = theme.cardBorder;
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, padX, cardY, maxW, cardH, 36);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = theme.accent;
      ctx.font = '900 76px system-ui, -apple-system, sans-serif';
      ctx.fillText(slide.headlineValue, padX + 44, cardY + 110);

      if (slide.unit) {
        const valW = ctx.measureText(slide.headlineValue).width;
        ctx.fillStyle = theme.textMuted;
        ctx.font = '700 28px system-ui, -apple-system, sans-serif';
        ctx.fillText(slide.unit.toUpperCase(), padX + 58 + valW, cardY + 110);
      }

      if (slide.deltaBadge) {
        ctx.fillStyle = theme.accent;
        drawRoundedRect(ctx, SLIDE_WIDTH - padX - 200, cardY + 56, 156, 48, 24);
        ctx.fill();
        ctx.fillStyle = theme.accentText;
        ctx.font = '800 24px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(slide.deltaBadge.slice(0, 12), SLIDE_WIDTH - padX - 122, cardY + 88);
        ctx.textAlign = 'left';
      }

      const bounds = { x: padX + 44, y: cardY + 170, width: maxW - 88, height: 340 };
      const layout = computeSparklineLayout(slide.points, bounds, slide.smooth);
      const revealW = bounds.width * Math.min(1, t * 2.2);

      if (layout.coords.length > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(bounds.x - 16, bounds.y - 24, revealW + 32, bounds.height + 48);
        ctx.clip();

        ctx.beginPath();
        ctx.moveTo(layout.coords[0].x, layout.coords[0].y);
        if (slide.smooth && layout.coords.length > 2) {
          for (let i = 0; i < layout.coords.length - 1; i++) {
            const curr = layout.coords[i];
            const next = layout.coords[i + 1];
            ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) / 2, (curr.y + next.y) / 2);
          }
          const last = layout.coords[layout.coords.length - 1];
          ctx.lineTo(last.x, last.y);
        } else {
          for (let i = 1; i < layout.coords.length; i++) {
            ctx.lineTo(layout.coords[i].x, layout.coords[i].y);
          }
        }

        if (slide.fillArea) {
          ctx.save();
          ctx.lineTo(layout.coords[layout.coords.length - 1].x, bounds.y + bounds.height);
          ctx.lineTo(layout.coords[0].x, bounds.y + bounds.height);
          ctx.closePath();
          const grad = ctx.createLinearGradient(0, bounds.y, 0, bounds.y + bounds.height);
          grad.addColorStop(0, `${theme.accent}59`);
          grad.addColorStop(1, `${theme.accent}00`);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.restore();
        }

        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();

        const peak = layout.coords[layout.peakIndex];
        if (peak && t > 0.35) {
          ctx.fillStyle = theme.textPrimary;
          ctx.strokeStyle = theme.accent;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(peak.x, peak.y, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      ctx.fillStyle = theme.textMuted;
      ctx.font = '600 24px system-ui, -apple-system, sans-serif';
      ctx.fillText(slide.startLabel, padX + 44, cardY + 592);
      if (slide.peakLabel) {
        ctx.fillStyle = theme.textPrimary;
        ctx.textAlign = 'center';
        ctx.fillText(slide.peakLabel.slice(0, 32), SLIDE_WIDTH / 2, cardY + 592);
      }
      ctx.fillStyle = theme.textMuted;
      ctx.textAlign = 'right';
      ctx.fillText(slide.endLabel, SLIDE_WIDTH - padX - 44, cardY + 592);
      ctx.textAlign = 'left';
      break;
    }

    case 'quiz': {
      ctx.fillStyle = theme.textPrimary;
      ctx.font = '900 58px system-ui, -apple-system, sans-serif';
      const qEndY = drawWrappedText(ctx, slide.question, padX, 340, maxW, 70);

      let optY = Math.max(660, qEndY + 60);
      slide.options.forEach((opt, idx) => {
        const isRight = idx === slide.correctIndex;
        ctx.fillStyle = isRight ? theme.accent : theme.cardBg;
        ctx.strokeStyle = isRight ? theme.accent : theme.cardBorder;
        drawRoundedRect(ctx, padX, optY, maxW, 124, 28);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isRight ? theme.accentText : theme.textPrimary;
        ctx.font = '700 32px system-ui, -apple-system, sans-serif';
        ctx.fillText(opt.slice(0, 42), padX + 36, optY + 74);
        optY += 150;
      });

      ctx.fillStyle = theme.accent;
      ctx.font = '900 44px system-ui, -apple-system, sans-serif';
      ctx.fillText(slide.revealValue, padX, 1520);
      if (slide.revealNote) {
        ctx.fillStyle = theme.textMuted;
        ctx.font = '500 28px system-ui, -apple-system, sans-serif';
        drawWrappedText(ctx, slide.revealNote, padX, 1590, maxW, 38);
      }
      break;
    }
  }

  ctx.restore();
}

export function renderProjectFrame(
  ctx: Canvas2D,
  project: WrapProject,
  theme: ThemeConfig,
  slideIndex: number,
  progress: number,
  locale: Locale = 'tr'
): void {
  const slide = project.slides[slideIndex];
  if (!slide) return;

  drawBackground(ctx, theme, slideIndex, progress);
  drawProgressBars(ctx, project.slides.length, slideIndex, progress, theme.accent);
  drawSlide(ctx, slide, theme, progress, locale);

  if (project.brandKit?.name) {
    ctx.fillStyle = theme.textMuted;
    ctx.font = '700 24px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(project.brandKit.name, SLIDE_WIDTH - 56, SLIDE_HEIGHT - 48);
    ctx.textAlign = 'left';
  }
}
