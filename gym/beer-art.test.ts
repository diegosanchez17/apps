import { describe, expect, it } from 'vitest';
import { beersArt, COLORS, GLASS, HANDLE, HEIGHT, mugCells, WIDTH } from './beer-art';

const at = (list: ReturnType<typeof mugCells>): Set<string> => new Set(list.map(({ x, y }) => `${x},${y}`));

describe('beer art', () => {
  it('is drawn in even rows with known colours only', () => {
    for (const art of [GLASS, HANDLE]) {
      expect(new Set(art.map((row) => row.length)).size).toBe(1);
      for (const cell of art.join('')) expect(cell === '.' || cell in COLORS).toBe(true);
    }
  });

  it('keeps every square on the grid, one per spot, also leaning', () => {
    for (const side of ['left', 'right'] as const) {
      for (const leaning of [false, true]) {
        const list = mugCells(side, leaning);
        expect(at(list).size).toBe(list.length);
        expect(list.every(({ x, y }) => Number.isInteger(x) && Number.isInteger(y))).toBe(true);
      }
    }
  });

  it('leans until the rims meet without overlapping, with the feet in place', () => {
    const offset = WIDTH - Math.max(...mugCells('right', false).map(({ x }) => x)) - 1;
    const left = mugCells('left', true);
    const right = mugCells('right', true).map((cell) => ({ ...cell, x: cell.x + offset }));
    const shared = [...at(left)].filter((spot) => at(right).has(spot));
    expect(shared).toEqual([]);
    const gap = Math.min(...GLASS.map((_, y) => Math.min(...right.filter((c) => c.y === y).map((c) => c.x)) - Math.max(...left.filter((c) => c.y === y).map((c) => c.x)) - 1));
    expect(gap).toBe(0);
    const foot = GLASS.length - 1;
    expect(left.filter((c) => c.y === foot)).toEqual(mugCells('left', false).filter((c) => c.y === foot));
  });

  it('has no curves, strokes or gradients', () => {
    const svg = beersArt();
    expect(svg).toContain(`viewBox="0 0 ${WIDTH} ${HEIGHT}"`);
    expect(svg).toContain('crispEdges');
    expect(svg).not.toMatch(/circle|stroke|Gradient|NaN|undefined/);
  });
});
