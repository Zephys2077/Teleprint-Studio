import { clamp, type Scene } from "../grid";
import { engrave, type Point } from "./etching";

export function field(s: Scene) {
  const { grid } = s;
  const width = grid.dx * grid.cols,
    height = grid.dy * grid.rows;
  return {
    left: grid.left,
    top: grid.top,
    width,
    height,
    right: grid.left + width,
    bottom: grid.top + height,
  };
}

export function phase(time: number, duration: number) {
  return ((time % duration) + duration) % duration;
}

export function smooth(start: number, end: number, value: number) {
  const k = clamp((value - start) / (end - start));
  return k * k * (3 - 2 * k);
}

export function ellipseMark(
  s: Scene,
  x: number,
  y: number,
  rx: number,
  ry: number,
  pigment: number,
  glyph: string,
) {
  s.grid.region(x - rx, y - ry, x + rx, y + ry, (xx, yy, i, j) => {
    if (((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2 <= 1)
      s.grid.cell(i, j, glyph, pigment);
  });
}

export function curve(
  s: Scene,
  points: readonly Point[],
  pigment: number,
  glyph?: string,
) {
  engrave(s.grid, points, pigment, glyph);
}
