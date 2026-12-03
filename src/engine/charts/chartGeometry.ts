export const HEATMAP_LEVEL_ALPHAS = [0, 0.14, 0.34, 0.62, 1.0] as const;

export interface ChartBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface HeatmapCell {
  index: number;
  col: number;
  row: number;
  x: number;
  y: number;
  size: number;
  radius: number;
  level: number;
  revealOrder: number;
}

export interface HeatmapLayout {
  cells: HeatmapCell[];
  gridX: number;
  gridY: number;
  gridWidth: number;
  gridHeight: number;
}

export function computeHeatmapLayout(
  columns: number,
  rows: number,
  levels: number[],
  bounds: ChartBounds
): HeatmapLayout {
  const safeCols = Math.max(1, columns);
  const safeRows = Math.max(1, rows);

  // Cell + gap ratio: gap is ~18% of cell size
  const stepX = bounds.width / (safeCols + (safeCols - 1) * 0.2);
  const stepY = bounds.height / (safeRows + (safeRows - 1) * 0.2);
  const size = Math.max(4, Math.floor(Math.min(stepX, stepY)));
  const gap = Math.max(2, Math.floor(size * 0.2));
  const radius = Math.max(2, Math.min(6, Math.floor(size * 0.22)));

  const gridWidth = safeCols * size + (safeCols - 1) * gap;
  const gridHeight = safeRows * size + (safeRows - 1) * gap;
  const gridX = bounds.x + Math.floor((bounds.width - gridWidth) / 2);
  const gridY = bounds.y + Math.floor((bounds.height - gridHeight) / 2);

  const cells: HeatmapCell[] = [];
  for (let col = 0; col < safeCols; col++) {
    const revealOrder = safeCols > 1 ? col / (safeCols - 1) : 0;
    for (let row = 0; row < safeRows; row++) {
      const index = col * safeRows + row;
      const rawLevel = levels[index] ?? 0;
      const level = Math.max(0, Math.min(4, Math.round(rawLevel)));
      cells.push({
        index,
        col,
        row,
        x: gridX + col * (size + gap),
        y: gridY + row * (size + gap),
        size,
        radius,
        level,
        revealOrder,
      });
    }
  }

  return { cells, gridX, gridY, gridWidth, gridHeight };
}

export interface SparklinePoint {
  x: number;
  y: number;
}

export interface SparklineLayout {
  coords: SparklinePoint[];
  linePath: string;
  areaPath: string;
  peakIndex: number;
  min: number;
  max: number;
}

export function computeSparklineLayout(
  points: number[],
  bounds: ChartBounds,
  smooth = true
): SparklineLayout {
  if (points.length === 0) {
    return { coords: [], linePath: '', areaPath: '', peakIndex: 0, min: 0, max: 0 };
  }

  let min = points[0];
  let max = points[0];
  let peakIndex = 0;

  for (let i = 1; i < points.length; i++) {
    const v = points[i];
    if (v < min) min = v;
    if (v > max) {
      max = v;
      peakIndex = i;
    }
  }

  const span = max - min;
  const count = points.length;
  const coords: SparklinePoint[] = points.map((v, i) => {
    const nx = count > 1 ? i / (count - 1) : 0.5;
    const ny = span === 0 ? 0.5 : (v - min) / span;
    return {
      x: bounds.x + nx * bounds.width,
      y: bounds.y + bounds.height - ny * bounds.height,
    };
  });

  let linePath = `M ${coords[0].x.toFixed(1)},${coords[0].y.toFixed(1)}`;
  if (smooth && coords.length > 2) {
    for (let i = 0; i < coords.length - 1; i++) {
      const curr = coords[i];
      const next = coords[i + 1];
      const midX = ((curr.x + next.x) / 2).toFixed(1);
      const midY = ((curr.y + next.y) / 2).toFixed(1);
      linePath += ` Q ${curr.x.toFixed(1)},${curr.y.toFixed(1)} ${midX},${midY}`;
    }
    const last = coords[coords.length - 1];
    linePath += ` L ${last.x.toFixed(1)},${last.y.toFixed(1)}`;
  } else {
    for (let i = 1; i < coords.length; i++) {
      linePath += ` L ${coords[i].x.toFixed(1)},${coords[i].y.toFixed(1)}`;
    }
  }

  const bottomY = (bounds.y + bounds.height).toFixed(1);
  const firstX = coords[0].x.toFixed(1);
  const lastX = coords[coords.length - 1].x.toFixed(1);
  const areaPath = `${linePath} L ${lastX},${bottomY} L ${firstX},${bottomY} Z`;

  return { coords, linePath, areaPath, peakIndex, min, max };
}

export function quantizeLevels(values: number[]): number[] {
  let max = 0;
  for (const v of values) {
    if (v > max) max = v;
  }
  if (max <= 0) return values.map(() => 0);

  return values.map((v) => {
    if (v <= 0) return 0;
    const ratio = v / max;
    if (ratio <= 0.25) return 1;
    if (ratio <= 0.5) return 2;
    if (ratio <= 0.75) return 3;
    return 4;
  });
}
