import { describe, expect, it } from 'vitest';
import { encodeQrMatrix } from '../qrCode';
import { buildPdfFromJpegs } from '../exportPdfCarousel';

describe('QR Code & 4:5 PDF Carousel', () => {
  it('encodes a valid square QR matrix with finder patterns', () => {
    const matrix = encodeQrMatrix('https://onewrap.app/#wrap=test');
    const n = matrix.length;
    expect(n).toBeGreaterThanOrEqual(21);
    expect(matrix.every((row) => row.length === n)).toBe(true);
    // Top-left 7x7 finder pattern outer border
    expect(matrix[0][0]).toBe(true);
    expect(matrix[0][6]).toBe(true);
    expect(matrix[6][0]).toBe(true);
    expect(matrix[3][3]).toBe(true);
  });

  it('builds a valid PDF 1.4 binary from JPEG pages', () => {
    const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const pdf = buildPdfFromJpegs([
      { width: 1080, height: 1350, jpeg: fakeJpeg },
      { width: 1080, height: 1350, jpeg: fakeJpeg },
    ]);
    const text = new TextDecoder('latin1').decode(pdf);
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('/Count 2');
    expect(text).toContain('/MediaBox [0 0 1080 1350]');
    expect(text.trim().endsWith('%%EOF')).toBe(true);
  });
});
