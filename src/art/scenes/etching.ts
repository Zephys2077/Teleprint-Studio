import { type Grid } from "../grid";

export type Point = readonly [number, number];
export type Pigment = (
  x: number,
  y: number,
  col: number,
  row: number,
) => readonly [string, number];
type Cubic = readonly [number, number, number, number, number, number];

export function contour(start: Point, ...segments: Cubic[]): Point[] {
  const points: Point[] = [start];
  let [x, y] = start;
  for (const [ax, ay, bx, by, cx, cy] of segments) {
    const length =
      Math.hypot(ax - x, ay - y) +
      Math.hypot(bx - ax, by - ay) +
      Math.hypot(cx - bx, cy - by);
    const count = Math.max(3, Math.ceil(length / 2.2));
    for (let i = 1; i <= count; i++) {
      const t = i / count,
        u = 1 - t;
      points.push([
        u ** 3 * x + 3 * u * u * t * ax + 3 * u * t * t * bx + t ** 3 * cx,
        u ** 3 * y + 3 * u * u * t * ay + 3 * u * t * t * by + t ** 3 * cy,
      ]);
    }
    x = cx;
    y = cy;
  }
  return points;
}

export function engrave(
  grid: Grid,
  points: readonly Point[],
  color: number,
  character?: string,
) {
  for (let k = 1; k < points.length; k++) {
    const [ax, ay] = points[k - 1],
      [bx, by] = points[k];
    const dx = bx - ax,
      dy = by - ay;
    const glyph =
      character ??
      (Math.abs(dx) > 2.8 * Math.abs(dy)
        ? "-"
        : Math.abs(dy) > 2.7 * Math.abs(dx)
          ? "|"
          : dx * dy > 0
            ? "\\"
            : "/");
    grid.stroke(ax, ay, bx, by, glyph, color);
  }
}

export function silhouette(
  grid: Grid,
  outline: readonly Point[],
  pigment: Pigment,
) {
  grid.polygon(outline, (x, y, col, row) => {
    const [glyph, color] = pigment(x, y, col, row);
    grid.cell(col, row, glyph, color);
  });
}
