import { hash, TAU, type Scene } from "../grid";
import { FigurePress } from "./figurePress";

export function relief(s: Scene) {
  return FigurePress.frame(s, 660, 816, 330, 408);
}

export function skyPhase(time: number) {
  return ((((time % 12) + 12) % 12) * TAU) / 12;
}

export function gesture(s: Scene) {
  const beat = (1 + Math.cos(skyPhase(s.time - 9))) * 0.5;
  return beat * beat * (0.25 + 0.75 * s.value.gesture);
}

export function lustre(s: Scene) {
  return 0.64 + 0.45 * s.value.lustre;
}

export function arc(
  p: FigurePress,
  x: number,
  y: number,
  rx: number,
  ry: number,
  from: number,
  to: number,
  color: number,
) {
  const steps = Math.max(
    8,
    Math.ceil((Math.abs(to - from) * Math.max(rx, ry)) / 12),
  );
  p.stroke(
    Array.from({ length: steps + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / steps;
      return [x + rx * Math.cos(a), y + ry * Math.sin(a)] as const;
    }),
    color,
  );
}

export function flecks(
  p: FigurePress,
  count: number,
  low: number,
  high: number,
  glyph: string,
) {
  const { left, right, top, bottom } = p.bounds();
  const start = Math.max(top, low),
    end = Math.min(bottom, high);
  if (end <= start) return;
  for (let i = 0; i < count; i++) {
    const x = left + (right - left) * hash(i, 3, p.scene.seed);
    const y = start + (end - start) * hash(i, 8, p.scene.seed);
    const glint = 0.37 + 0.16 * Math.cos(skyPhase(p.scene.time) + i * 4.7);
    p.fleck(x, y, i % 13 ? glyph : "+", p.ink(i % 13 ? 1 : 3, glint));
  }
}
