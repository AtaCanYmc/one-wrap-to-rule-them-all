import { describe, expect, it } from 'vitest';
import {
  computeHeatmapLayout,
  computeSparklineLayout,
  quantizeLevels,
} from './chartGeometry';

describe('chartGeometry', () => {
  it('computes bounded heatmap cells with 0..1 revealOrder', () => {
    const layout = computeHeatmapLayout(10, 7, new Array(70).fill(2), {
      x: 10,
      y: 20,
      width: 400,
      height: 280,
    });
    expect(layout.cells).toHaveLength(70);
    expect(layout.cells[0].revealOrder).toBe(0);
    expect(layout.cells[layout.cells.length - 1].revealOrder).toBe(1);
    for (const c of layout.cells) {
      expect(c.x).toBeGreaterThanOrEqual(10);
      expect(c.y).toBeGreaterThanOrEqual(20);
      expect(c.x + c.size).toBeLessThanOrEqual(410);
      expect(c.y + c.size).toBeLessThanOrEqual(300);
    }
  });

  it('handles flat sparkline points without NaN and computes smooth/linear paths', () => {
    const flat = computeSparklineLayout([10, 10, 10, 10], { x: 0, y: 0, width: 300, height: 100 });
    expect(flat.coords).toHaveLength(4);
    expect(flat.coords.every((p) => Number.isFinite(p.y) && p.y === 50)).toBe(true);
    expect(flat.linePath).toContain('Q ');

    const linear = computeSparklineLayout([1, 5, 2], { x: 0, y: 0, width: 200, height: 100 }, false);
    expect(linear.peakIndex).toBe(1);
    expect(linear.linePath).not.toContain('Q ');
    expect(linear.areaPath.endsWith('Z')).toBe(true);
  });

  it('quantizes raw counts into 0..4 levels', () => {
    expect(quantizeLevels([0, 2, 5, 7, 10])).toEqual([0, 1, 2, 3, 4]);
    expect(quantizeLevels([0, 0, 0])).toEqual([0, 0, 0]);
  });
});
