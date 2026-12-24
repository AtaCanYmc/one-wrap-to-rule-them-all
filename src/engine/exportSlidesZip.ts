import type { Locale } from '../i18n/types';
import { resolveTheme } from '../schema/themes';
import type { WrapProject } from '../schema/wrap.schema';
import { renderProjectFrame, SLIDE_HEIGHT, SLIDE_WIDTH } from './slideCanvas';
import { createStoredZip, type ZipEntry } from './zip';

function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        reject(new Error('PNG oluşturulamadı.'));
        return;
      }
      resolve(new Uint8Array(await blob.arrayBuffer()));
    }, 'image/png');
  });
}

export async function exportSlidesToZip(project: WrapProject, locale?: Locale): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = SLIDE_WIDTH;
  canvas.height = SLIDE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D bağlamı oluşturulamadı.');
  }

  const theme = resolveTheme(project.themeId, project.customTheme);
  const entries: ZipEntry[] = [];

  for (let i = 0; i < project.slides.length; i++) {
    const slide = project.slides[i];
    renderProjectFrame(ctx, project, theme, i, 1, locale);
    const data = await canvasToPngBytes(canvas);
    const indexLabel = String(i + 1).padStart(2, '0');
    entries.push({ name: `${indexLabel}-${slide.type}.png`, data });
  }

  return createStoredZip(entries);
}
