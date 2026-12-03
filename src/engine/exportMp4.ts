import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { resolveTheme, type ThemeConfig } from '../schema/themes';
import type { Slide, WrapProject } from '../schema/wrap.schema';

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 60;
const FRAME_DURATION_US = Math.round(1_000_000 / FPS);

export function isMp4ExportSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof VideoEncoder !== 'undefined' &&
    typeof VideoFrame !== 'undefined'
  );
}

function easeOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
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

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

function drawBackground(ctx: CanvasRenderingContext2D, theme: ThemeConfig, slideIndex: number, t: number) {
  ctx.fillStyle = theme.bgBase;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const [c1, c2, c3] = theme.meshColors;
  const drift = Math.sin(t * Math.PI * 2 + slideIndex) * 80;

  const blobs: Array<[number, number, number, string]> = [
    [220 + drift, 280, 520, c1],
    [WIDTH - 180 - drift, HEIGHT * 0.48, 540, c2],
    [WIDTH * 0.4, HEIGHT - 220 + drift * 0.5, 480, c3],
  ];

  for (const [bx, by, radius, color] of blobs) {
    const grad = ctx.createRadialGradient(bx, by, 0, bx, by, radius);
    grad.addColorStop(0, `${color}55`);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
}

function drawProgressBars(
  ctx: CanvasRenderingContext2D,
  total: number,
  activeIdx: number,
  progress: number,
  accent: string
) {
  const padX = 56;
  const gap = 14;
  const barW = (WIDTH - padX * 2 - gap * (total - 1)) / total;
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

function drawSlide(
  ctx: CanvasRenderingContext2D,
  slide: Slide,
  theme: ThemeConfig,
  t: number
) {
  const padX = 88;
  const maxW = WIDTH - padX * 2;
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
      drawRoundedRect(ctx, WIDTH - padX - 240, 134, 240, 52, 26);
      ctx.fill();
      ctx.fillStyle = theme.accentText;
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(slide.badge.slice(0, 18), WIDTH - padX - 120, 168);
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
      ctx.fillText(animatedVal.toLocaleString('tr-TR'), padX, 780);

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
        ctx.fillText(item.metric, WIDTH - padX - 36, y + 88);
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

      ctx.fillStyle = theme.textPrimary;
      ctx.font = '900 76px system-ui, -apple-system, sans-serif';
      const nextY = drawWrappedText(ctx, slide.title, padX, 710, maxW, 88);

      ctx.fillStyle = theme.textMuted;
      ctx.font = '500 34px system-ui, -apple-system, sans-serif';
      drawWrappedText(ctx, slide.description, padX, nextY + 32, maxW, 48);

      let chipX = padX;
      let chipY = 1480;
      ctx.font = '600 26px system-ui, -apple-system, sans-serif';
      for (const trait of slide.traits) {
        const w = ctx.measureText(trait).width + 48;
        if (chipX + w > WIDTH - padX) {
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
      drawRoundedRect(ctx, WIDTH - padX - 200, 134, 200, 52, 26);
      ctx.fill();
      ctx.fillStyle = theme.accentText;
      ctx.font = '900 26px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(slide.deltaLabel, WIDTH - padX - 100, 169);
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
        ctx.fillText(b.value, WIDTH - padX - 40, by + 78);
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
  }

  ctx.restore();
}

export async function exportProjectToMp4(
  project: WrapProject,
  onProgress?: (percent: number) => void
): Promise<Blob> {
  if (!isMp4ExportSupported()) {
    throw new Error('Tarayıcınız WebCodecs MP4 dışa aktarımını desteklemiyor.');
  }

  const codecs = ['avc1.640028', 'avc1.420028'];
  let selectedCodec: string | null = null;
  for (const codec of codecs) {
    const support = await VideoEncoder.isConfigSupported({
      codec,
      width: WIDTH,
      height: HEIGHT,
      bitrate: 6_000_000,
      framerate: FPS,
    });
    if (support.supported) {
      selectedCodec = codec;
      break;
    }
  }

  if (!selectedCodec) {
    throw new Error('H.264 video kodlayıcı bu tarayıcıda desteklenmiyor.');
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: { codec: 'avc', width: WIDTH, height: HEIGHT, frameRate: FPS },
    fastStart: 'in-memory',
  });

  let encoderError: unknown = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encoderError = err;
    },
  });

  encoder.configure({
    codec: selectedCodec,
    width: WIDTH,
    height: HEIGHT,
    bitrate: 6_000_000,
    framerate: FPS,
  });

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D bağlamı oluşturulamadı.');
  }

  const theme = resolveTheme(project.themeId, project.customTheme);
  const slideFrameCounts = project.slides.map((s) =>
    Math.max(1, Math.round((s.durationMs / 1000) * FPS))
  );
  const totalFrames = slideFrameCounts.reduce((acc, n) => acc + n, 0);
  let globalFrame = 0;

  for (let sIdx = 0; sIdx < project.slides.length; sIdx++) {
    const slide = project.slides[sIdx];
    const frames = slideFrameCounts[sIdx];

    for (let f = 0; f < frames; f++) {
      if (encoderError) throw encoderError;

      const t = f / frames;
      drawBackground(ctx, theme, sIdx, t);
      drawProgressBars(ctx, project.slides.length, sIdx, t, theme.accent);
      drawSlide(ctx, slide, theme, t);

      if (project.brandKit?.name) {
        ctx.fillStyle = theme.textMuted;
        ctx.font = '700 24px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(project.brandKit.name, WIDTH - 56, HEIGHT - 48);
        ctx.textAlign = 'left';
      }

      const timestampUs = globalFrame * FRAME_DURATION_US;
      const frame = new VideoFrame(canvas, {
        timestamp: timestampUs,
        duration: FRAME_DURATION_US,
      });

      encoder.encode(frame, { keyFrame: globalFrame % 120 === 0 });
      frame.close();

      globalFrame++;
      if (globalFrame % 15 === 0) {
        onProgress?.(Math.min(99, Math.round((globalFrame / totalFrames) * 100)));
      }
      if (encoder.encodeQueueSize > 8) {
        await new Promise((r) => setTimeout(r, 8));
      }
    }
  }

  await encoder.flush();
  encoder.close();
  muxer.finalize();
  onProgress?.(100);

  return new Blob([target.buffer], { type: 'video/mp4' });
}
