import type { Canvas2D } from './slideCanvas';

// Byte-mode, EC Level L capacity & EC codewords for QR Versions 1..10
const VERSION_SPECS: Array<{
  version: number;
  size: number;
  dataBytes: number;
  ecBytes: number;
  align: number[];
}> = [
  { version: 1, size: 21, dataBytes: 19, ecBytes: 7, align: [] },
  { version: 2, size: 25, dataBytes: 34, ecBytes: 10, align: [6, 18] },
  { version: 3, size: 29, dataBytes: 55, ecBytes: 15, align: [6, 22] },
  { version: 4, size: 33, dataBytes: 80, ecBytes: 20, align: [6, 26] },
  { version: 5, size: 37, dataBytes: 108, ecBytes: 26, align: [6, 30] },
  { version: 6, size: 41, dataBytes: 136, ecBytes: 18, align: [6, 34] },
  { version: 7, size: 45, dataBytes: 156, ecBytes: 20, align: [6, 22, 38] },
  { version: 8, size: 49, dataBytes: 194, ecBytes: 24, align: [6, 24, 42] },
  { version: 9, size: 53, dataBytes: 232, ecBytes: 30, align: [6, 26, 46] },
  { version: 10, size: 57, dataBytes: 274, ecBytes: 18, align: [6, 28, 50] },
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

function computeFormatBits(mask: number): number {
  const data = (1 << 3) | mask; // EC Level L = 01
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if (rem & (1 << i)) rem ^= 0x537 << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

export function encodeQrMatrix(text: string): boolean[][] {
  const payload = new TextEncoder().encode(text);
  const spec =
    VERSION_SPECS.find((s) => payload.length + 2 <= s.dataBytes) ??
    VERSION_SPECS[VERSION_SPECS.length - 1];
  const clampedPayload = payload.slice(0, spec.dataBytes - 2);

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(clampedPayload.length, spec.version >= 10 ? 16 : 8);
  for (const b of clampedPayload) pushBits(b, 8);
  pushBits(0, Math.min(4, spec.dataBytes * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = new Uint8Array(spec.dataBytes);
  for (let i = 0; i < bits.length / 8; i++) {
    let byte = 0;
    for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i * 8 + b];
    dataBytes[i] = byte;
  }
  const padBytes = [0xec, 0x11];
  for (let i = bits.length / 8; i < spec.dataBytes; i++) {
    dataBytes[i] = padBytes[(i - bits.length / 8) % 2];
  }

  const ecBytes = rsEncode(dataBytes, spec.ecBytes);
  const allBits: number[] = [];
  for (const b of dataBytes) for (let i = 7; i >= 0; i--) allBits.push((b >> i) & 1);
  for (const b of ecBytes) for (let i = 7; i >= 0; i--) allBits.push((b >> i) & 1);

  const n = spec.size;
  const grid: Array<Array<boolean | null>> = Array.from({ length: n }, () =>
    new Array<boolean | null>(n).fill(null)
  );
  const reserved: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));

  const setModule = (r: number, c: number, val: boolean, lock = true) => {
    if (r < 0 || r >= n || c < 0 || c >= n) return;
    grid[r][c] = val;
    if (lock) reserved[r][c] = true;
  };

  const drawFinder = (r0: number, c0: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= n || c < 0 || c >= n) continue;
        const inBorder = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const val =
          inBorder &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setModule(r, c, val);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  for (let i = 8; i < n - 8; i++) {
    setModule(6, i, i % 2 === 0);
    setModule(i, 6, i % 2 === 0);
  }
  setModule(n - 8, 8, true);

  for (const r0 of spec.align) {
    for (const c0 of spec.align) {
      if (reserved[r0]?.[c0]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const val = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setModule(r0 + dr, c0 + dc, val);
        }
      }
    }
  }

  // Reserve format info areas
  for (let i = 0; i <= 8; i++) {
    if (!reserved[8][i]) reserved[8][i] = true;
    if (!reserved[i][8]) reserved[i][8] = true;
  }
  for (let i = n - 8; i < n; i++) {
    reserved[8][i] = true;
    reserved[i][8] = true;
  }

  let bitIdx = 0;
  let up = true;
  for (let col = n - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < n; step++) {
      const r = up ? n - 1 - step : step;
      for (const c of [col, col - 1]) {
        if (reserved[r][c]) continue;
        const rawBit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
        const masked = (r + c) % 2 === 0 ? rawBit ^ 1 : rawBit;
        grid[r][c] = masked === 1;
      }
    }
    up = !up;
  }

  const fmt = computeFormatBits(0);
  for (let i = 0; i <= 5; i++) setModule(8, i, ((fmt >> i) & 1) === 1);
  setModule(8, 7, ((fmt >> 6) & 1) === 1);
  setModule(8, 8, ((fmt >> 7) & 1) === 1);
  setModule(7, 8, ((fmt >> 8) & 1) === 1);
  for (let i = 9; i < 15; i++) setModule(14 - i, 8, ((fmt >> i) & 1) === 1);

  for (let i = 0; i < 8; i++) setModule(n - 1 - i, 8, ((fmt >> i) & 1) === 1);
  for (let i = 8; i < 15; i++) setModule(8, n - 15 + i, ((fmt >> i) & 1) === 1);

  return grid.map((row) => row.map((cell) => Boolean(cell)));
}

export function drawQrCode(
  ctx: Canvas2D,
  text: string,
  x: number,
  y: number,
  size: number,
  dark = '#0f172a',
  light = '#ffffff'
): void {
  const matrix = encodeQrMatrix(text);
  const n = matrix.length;
  const pad = Math.round(size * 0.08);
  const cell = (size - pad * 2) / n;

  ctx.fillStyle = light;
  ctx.fillRect(x, y, size, size);

  ctx.fillStyle = dark;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        ctx.fillRect(x + pad + c * cell, y + pad + r * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }
}
