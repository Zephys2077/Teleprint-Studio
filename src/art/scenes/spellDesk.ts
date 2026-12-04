import { TAU, type Scene } from "../grid";
import type { Point } from "./engraving";
import { FigurePress } from "./figurePress";
import { smooth } from "./landscapePaper";

export function clock(scene: Scene) {
  return scene.time % 20;
}

export function beat(time: number, from: number, to: number) {
  return smooth((time - from) / (to - from));
}

export function portrait(scene: Scene) {
  const g = scene.grid;
  return g.dx * g.cols < g.dy * g.rows * 0.83;
}

export function rim(
  p: FigurePress,
  x: number,
  y: number,
  rx: number,
  ry: number,
  ink: number,
  start = 0,
  end = TAU,
) {
  const points: Point[] = [];
  const segments = Math.ceil((48 * Math.abs(end - start)) / TAU);
  for (let i = 0; i <= segments; i++) {
    const a = start + ((end - start) * i) / Math.max(segments, 1);
    points.push([x + rx * Math.cos(a), y + ry * Math.sin(a)]);
  }
  p.stroke(points, ink);
}
