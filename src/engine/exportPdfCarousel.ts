import type { Locale } from '../i18n/types';
import { resolveTheme } from '../schema/themes';
import type { WrapProject } from '../schema/wrap.schema';
import { drawQrCode } from './qrCode';
import { renderProjectFrame, SLIDE_HEIGHT, SLIDE_WIDTH } from './slideCanvas';

export interface PdfJpegPage {
  width: number;
  height: number;
  jpeg: Uint8Array;
}

const PDF_WIDTH = 1080;
const PDF_HEIGHT = 1350; // 4:5 LinkedIn carousel

function encodeAscii(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

export function buildPdfFromJpegs(pages: PdfJpegPage[]): Uint8Array {
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteLength = 0;

  const push = (data: Uint8Array) => {
    chunks.push(data);
    byteLength += data.byteLength;
  };
  const pushStr = (str: string) => push(encodeAscii(str));

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const pageIds: number[] = [];
  let nextObjId = 3; // 1 = Catalog, 2 = Pages

  const pageObjects: Array<{
    pageId: number;
    contentId: number;
    imageId: number;
    page: PdfJpegPage;
  }> = [];

  for (const page of pages) {
    const pageId = nextObjId++;
    const contentId = nextObjId++;
    const imageId = nextObjId++;
    pageIds.push(pageId);
    pageObjects.push({ pageId, contentId, imageId, page });
  }

  const writeObj = (id: number, body: string | Uint8Array[]) => {
    offsets[id] = byteLength;
    pushStr(`${id} 0 obj\n`);
    if (typeof body === 'string') {
      pushStr(body);
    } else {
      for (const part of body) push(part);
    }
    pushStr('\nendobj\n');
  };

  writeObj(1, `<< /Type /Catalog /Pages 2 0 R >>`);
  writeObj(
    2,
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`
  );

  for (const { pageId, contentId, imageId, page } of pageObjects) {
    const streamCmd = `q\n${page.width} 0 0 ${page.height} 0 0 cm\n/Im0 Do\nQ\n`;
    writeObj(
      pageId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.width} ${page.height}] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    writeObj(contentId, `<< /Length ${streamCmd.length} >>\nstream\n${streamCmd}endstream`);
    writeObj(imageId, [
      encodeAscii(
        `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.byteLength} >>\nstream\n`
      ),
      page.jpeg,
      encodeAscii('\nendstream'),
    ]);
  }

  const xrefOffset = byteLength;
  pushStr(`xref\n0 ${nextObjId}\n0000000000 65535 f \n`);
  for (let id = 1; id < nextObjId; id++) {
    pushStr(`${String(offsets[id] ?? 0).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${nextObjId} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const out = new Uint8Array(byteLength);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.byteLength;
  }
  return out;
}

function canvasToJpegBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error('JPEG oluşturulamadı.'));
          return;
        }
        resolve(new Uint8Array(await blob.arrayBuffer()));
      },
      'image/jpeg',
      0.92
    );
  });
}

export async function exportProjectToLinkedInPdf(
  project: WrapProject,
  shareUrl: string,
  locale?: Locale
): Promise<Blob> {
  const slideCanvas = document.createElement('canvas');
  slideCanvas.width = SLIDE_WIDTH;
  slideCanvas.height = SLIDE_HEIGHT;
  const slideCtx = slideCanvas.getContext('2d');

  const pdfCanvas = document.createElement('canvas');
  pdfCanvas.width = PDF_WIDTH;
  pdfCanvas.height = PDF_HEIGHT;
  const pdfCtx = pdfCanvas.getContext('2d');

  if (!slideCtx || !pdfCtx) {
    throw new Error('Canvas 2D bağlamı oluşturulamadı.');
  }

  const theme = resolveTheme(project.themeId, project.customTheme);
  const scale = PDF_HEIGHT / SLIDE_HEIGHT;
  const drawW = Math.round(SLIDE_WIDTH * scale);
  const offsetX = Math.round((PDF_WIDTH - drawW) / 2);

  const qrTarget =
    shareUrl.length <= 260 ? shareUrl : shareUrl.split('#')[0] || 'https://atacanymc.github.io/one-wrap-to-rule-them-all/';

  const pages: PdfJpegPage[] = [];
  for (let i = 0; i < project.slides.length; i++) {
    renderProjectFrame(slideCtx, project, theme, i, 1, locale);

    pdfCtx.fillStyle = theme.bgBase;
    pdfCtx.fillRect(0, 0, PDF_WIDTH, PDF_HEIGHT);
    pdfCtx.drawImage(slideCanvas, offsetX, 0, drawW, PDF_HEIGHT);

    if (i === project.slides.length - 1) {
      drawQrCode(pdfCtx, qrTarget, PDF_WIDTH - 208, PDF_HEIGHT - 208, 176);
    }

    const jpeg = await canvasToJpegBytes(pdfCanvas);
    pages.push({ width: PDF_WIDTH, height: PDF_HEIGHT, jpeg });
  }

  const pdfBytes = buildPdfFromJpegs(pages);
  return new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
}
