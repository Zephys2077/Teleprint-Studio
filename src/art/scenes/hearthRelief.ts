import { clamp, TAU, type Scene } from "../grid";
import { FigurePress } from "./figurePress";

export function relief(s: Scene) {
  const time = ((s.time % 12) + 12) % 12;
  return new FigurePress({ ...s, time }, [1, 0, 0, 1, 0, 0]);
}

export function beat(s: Scene) {
  return Math.pow((1 + Math.cos(((s.time - 9) * TAU) / 12)) / 2, 4);
}

export function shine(s: Scene) {
  return 0.79 + 0.31 * clamp(s.value.lustre ?? 0.65);
}

// A die-cut profile. The highlight ends at the ridge of the nose, leaving
// the socket, wing of the nostril and underside of the jaw in half-tone.
export function cutProfile(
  p: FigurePress,
  age: "young" | "mature" | "athlete",
) {
  const l = shine(p.scene),
    pale = p.ink(3, l),
    skin = p.ink(2, l);
  const soft = p.blend(1, 2, 0.66, l),
    hollow = p.blend(0, 1, 0.7, l);
  p.path(
    "M 1 12 Q 6 6 12 9 L 15 16 Q 11 20 11 23 Q 11 26 16 29 L 15 31 L -3 30 Q 2 23 2 17 Z",
    soft,
    "skin",
    0.88,
  );
  p.path(
    "M 3 17 Q 7 20 11 18 L 10 23 L 7 27 Q 5 23 3 23 Z",
    p.blend(0, 2, 0.43),
    "skin",
  );
  p.trace("M 3 23 Q 8 26 12 28", p.ink(2, 0.77));
  p.path(
    "M -1 11 C -2 6 0 1 5 0 C 9 -2 14 0 16 3 Q 17.5 5.5 17.3 8.3 Q 17 9.2 18.2 10.9 L 20.2 13.9 Q 20.8 14.7 19.5 15 L 18.1 15.1 L 18.3 16.2 L 19 16.8 L 18.1 17.5 L 18.5 18.2 L 17.4 19 L 17 20.7 Q 16.6 22 14.1 21.8 Q 10 21.2 6 17.8 Q 2 17 0.3 14.4 Z",
    skin,
    "skin",
    0.88,
  );
  p.path(
    "M 4 3 Q 8 0 12 2 Q 10 4 8 8 Q 8 11 10 12 Q 10 14 8.4 15 Q 7.3 16.1 8.7 17.4 L 13.8 21.3 Q 9.5 20.7 6 17.9 Q 3 17.4 1.4 15 L 0 10 Z",
    soft,
    "skin",
    0.72,
  );
  p.path(
    "M 11.2 3 Q 14 1.7 15.6 4 Q 16.7 6 16.6 7.3 Q 14 6.1 11.6 7.5 L 10.3 8.2 Q 11.1 5.5 11.2 3 Z",
    p.blend(2, 3, 0.62, l),
    "skin",
    0.83,
  );
  p.path(
    "M 12 12.6 Q 14.1 11.1 16.6 11.2 L 18.8 14 Q 17 13.6 16.2 14.2 Q 13 13.9 11.6 15.5 Z",
    p.blend(2, 3, 0.52, l),
    "skin",
    0.8,
  );
  p.path(
    "M 10.9 8.9 Q 12 7.1 13.8 7.2 Q 15 7.1 16.1 7.9 Q 13.6 7.6 11.7 9.1 Z",
    hollow,
    "skin",
    0.72,
  );
  p.path(
    "M 8.2 11.7 Q 9.3 10.9 11.4 11.3 Q 11.9 12.2 13.8 12.3 Q 11.3 12.9 9 14.5 Z",
    p.blend(1, 2, 0.77, l),
    "skin",
    0.82,
  );
  p.trace(
    "M 12.2 10.5 Q 14.1 8.9 16.8 9.8 M 14.4 10.9 L 16.1 10.1",
    p.blend(0, 1, 0.68),
  );
  p.fleck(15.5, 9.9, "o", p.ink(0, 0.81));
  p.trace("M 17.1 9.6 Q 18 12.2 19.8 14", pale);
  p.fleck(17.9, 14.9, "-", hollow);
  p.trace("M 15.9 17.4 Q 17 17.1 18.3 17.3", p.blend(0, 4, 0.38));
  p.trace("M 14 20.8 Q 15.2 21.5 16.5 20.8", p.blend(2, 3, 0.53));
  p.trace("M 9.5 16.9 Q 10.7 18.6 12.5 19.1", p.blend(1, 2, 0.79));
  if (age === "mature")
    p.trace("M 13.2 10.9 L 14.4 11.2 M 16 15.3 Q 15.5 16.1 15.7 16.6", soft);
  p.path(
    "M -1 14 Q -3 10 -2 5 Q -0.5 -1 4 -2 Q 8.6 -4 13.4 -.7 Q 15.4 .1 16 2.4 Q 11.6 1 9.5 3.4 Q 7.4 4.9 7.1 8.1 L 5.7 10.5 L 4.5 12.2 Q 4.3 15.1 2 17.2 Q 0 17 -.8 15.9 Z",
    p.ink(0, 1.05),
    "fur",
    0.8,
  );
  p.trace(
    "M -1 9 Q 0 1 7.8 -.6 Q 10.7 -1.5 13.6 .6 M -.7 12 Q .1 5.1 6.6 2.4 M 1.3 12.3 Q 2.6 6.1 7.2 3.7 M 2.1 14.4 Q 4.7 11.3 5.8 7.5",
    p.blend(0, 1, 0.8),
  );
  p.trace(
    "M 5 12.8 Q 4.4 10.9 6.3 10.2 Q 8.1 10.8 6.9 13.5 Q 6 15.1 5.3 14",
    p.blend(1, 2, 0.83),
  );
  p.fleck(6, 12.2, "c", p.blend(0, 2, 0.36));
  if (age !== "athlete") p.fleck(5.9, 15.1, "o", p.ink(4, 0.96));
}

export function foldedMantle(p: FigurePress, silk: number, hem: number) {
  p.path(
    "M -2 0 Q 3 4 10 8 Q 20 5 25 3 Q 30 5 31 11 L 33 27 Q 29 36 27 39 L -4 40 Q -8 35 -9 31 L -8 12 Q -7 5 -2 0 Z",
    silk,
    "cloth",
    0.82,
  );
  p.path(
    "M -1 1 Q 6 11 23 6 Q 13 16 2 13 Q -1 17 2 24 L 7 39 L -3 39 Q -8 32 -7 21 Q -6 8 -1 1 Z",
    p.blend(0, 1, 0.65),
    "cloth",
    0.75,
  );
  p.path(
    "M 2 9 Q 12 13 22 7 Q 17 14 6 16 L 4 22 L 3 14 Z M 10 21 Q 21 14 27 7 Q 23 17 16 22 Q 9 29 8 35 Z",
    hem,
    "linen",
    0.72,
  );
  p.trace(
    "M -1 2 Q 8 12 21 7 M 3 24 Q 6 20 16 17 M 11 36 Q 17 23 28 14 M 19 37 Q 23 27 29 23",
    p.blend(1, 3, 0.48),
  );
}
