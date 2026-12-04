import { TAU, hash, type Scene } from "../grid";
import { FigurePress, type Surface } from "./figurePress";
import type { Point } from "./engraving";
import { smooth } from "./landscapePaper";

export function transition(a: number, b: number, value: number) {
  return smooth((value - a) / (b - a));
}

export function narrowFrame(scene: Scene) {
  const g = scene.grid;
  return 1 - transition(0.65, 1.62, (g.cols * g.dx) / (g.rows * g.dy));
}

export function panel(
  p: FigurePress,
  x: number,
  y: number,
  w: number,
  h: number,
  ink: number,
  surface: Surface = "wood",
  relief = 0.48,
) {
  p.polygon(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    ink,
    surface,
    relief,
  );
}

export function arc(
  p: FigurePress,
  x: number,
  y: number,
  rx: number,
  ry: number,
  a: number,
  b: number,
  ink: number,
  steps = 28,
) {
  const points: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = a + ((b - a) * i) / steps;
    points.push([x + rx * Math.cos(t), y + ry * Math.sin(t)]);
  }
  p.stroke(points, ink);
}

export function snowfall(p: FigurePress, seconds: number) {
  const { left, right, top, bottom } = p.bounds();
  const w = right - left;
  const h = bottom - top;
  const count = Math.max(48, Math.min(240, Math.round((w * h) / 5400)));
  for (let i = 0; i < count; i++) {
    const depth = hash(i, 63, p.scene.seed);
    const laps = depth > 0.6 ? 2 : 1;
    const a = TAU * (seconds / 20 + hash(i, 66, p.scene.seed));
    const x0 = hash(i, 64, p.scene.seed);
    const x = left + ((x0 + seconds / 20 + 0.022 * Math.sin(a) + 1) % 1) * w;
    const y =
      top + ((hash(i, 65, p.scene.seed) + (laps * seconds) / 20) % 1) * h;
    p.fleck(
      x,
      y,
      depth > 0.88 ? "*" : depth > 0.56 ? "'" : ".",
      p.ink(4, 0.22 + 0.59 * depth),
    );
  }
}
