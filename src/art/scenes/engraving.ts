import { clamp, type Scene } from "../grid";

export type Point = readonly [number, number];

export function outline(...segments: number[][]): Point[] {
  const points: Point[] = [[segments[0][0], segments[0][1]]];
  for (const segment of segments.slice(1)) {
    if (segment.length === 2) {
      points.push([segment[0], segment[1]]);
      continue;
    }
    const [ax, ay] = points[points.length - 1];
    const [bx, by, cx, cy, dx, dy] = segment;
    for (let i = 1; i <= 12; i++) {
      const t = i / 12,
        u = 1 - t;
      points.push([
        u ** 3 * ax + 3 * u * u * t * bx + 3 * u * t * t * cx + t ** 3 * dx,
        u ** 3 * ay + 3 * u * u * t * by + 3 * u * t * t * cy + t ** 3 * dy,
      ]);
    }
  }
  return points;
}

export function incise(
  s: Scene,
  points: readonly Point[],
  colour: number,
  shiftY = 0,
) {
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [xx, yy] = points[i];
    const slope = (yy - y) / (xx - x || 0.0001);
    const ch =
      Math.abs(slope) > 1.8
        ? "|"
        : Math.abs(slope) < 0.35
          ? "-"
          : slope > 0
            ? "\\"
            : "/";
    s.grid.stroke(x, y + shiftY, xx, yy + shiftY, ch, colour);
  }
}

export function ridge(distance: number, width: number) {
  const k = clamp(1 - Math.abs(distance) / width);
  return k * k;
}
