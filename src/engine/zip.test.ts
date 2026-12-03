import { describe, expect, it } from 'vitest';
import { createStoredZipBytes } from './zip';

describe('zip', () => {
  it('writes valid Local File Header, Central Directory, and EOCD signatures', () => {
    const bytes = createStoredZipBytes([
      { name: '01-hero.png', data: new Uint8Array([137, 80, 78, 71]) },
      { name: '02-stat.png', data: new Uint8Array([1, 2, 3, 4, 5]) },
    ]);

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(view.getUint32(0, true)).toBe(0x04034b50);

    const eocdOffset = bytes.length - 22;
    expect(view.getUint32(eocdOffset, true)).toBe(0x06054b50);
    expect(view.getUint16(eocdOffset + 8, true)).toBe(2);
    expect(view.getUint16(eocdOffset + 10, true)).toBe(2);
  });
});
