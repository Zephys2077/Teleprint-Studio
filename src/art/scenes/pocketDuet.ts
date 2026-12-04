import { TAU, hash, type Scene } from "../grid";
import { FigurePress } from "./figurePress";
import { beat, clock, portrait, rim } from "./spellDesk";

function lidAngle(t: number) {
  return 1 - 2.53 * beat(t, 0.5, 4.7) * (1 - beat(t, 16.9, 19.5));
}

function paintLid(base: FigurePress, reach: number) {
  if (Math.abs(reach) < 0.045) {
    base.stroke(
      [
        [-51, -13],
        [47, -10],
      ],
      base.ink(3, 0.88),
    );
    return;
  }
  const p = base.pose(0, -12, 0, 0, 0, 1, Math.abs(reach));
  if (reach > 0) {
    p.path(
      "M -51 -.6 L 47 1 L 58 24 Q 58 27 53 28 L -43 34 Q -46 33 -49 29 L -54 5 Z",
      p.ink(1, 0.96),
      "wood",
      0.68,
    );
    p.trace("M -49 2 L 45 3.5 L 53 23 L -43 29 Z", p.ink(2, 1.06));
    p.trace("M -8 16 L 0 10.5 L 9 15 L .5 21 Z", p.ink(3, 0.95));
    return;
  }
  p.path(
    "M -50 .8 L -54 -28 Q -54 -33 -48 -33 L 43 -30 Q 49 -30 50 -26 L 47 2 Z",
    p.ink(1, 1.04),
    "wood",
    0.71,
  );
  p.path(
    "M -47 -2 L -51 -29 L 46 -26 L 43 -1 Z",
    p.ink(0, 0.61),
    "linen",
    0.48,
  );
  p.trace("M -47 -2 L -51 -29 L 46 -26 L 43 -1 Z", p.ink(3, 1.03));
  p.oval(-2, -15, 21, 9.7, p.ink(3, 0.92), "glaze", 0.7);
  p.oval(-2, -15, 19, 8.4, p.ink(0, 0.73), "glaze", 0.55);
  for (const side of [-1, 1]) {
    const girl = p.pose(-2 + side * 6.5, -15, 0, 0, 0, -side, 1);
    girl.path(
      "M -5.8 6.4 Q -5.2 2.4 -1.4 1.3 L 1.4 1.1 Q 3.5 3.0 5.5 7.2 Z",
      girl.ink(side < 0 ? 1 : 0, 1.13),
      "cloth",
      0.67,
    );
    girl.path(
      "M -2 1 Q -4 -3 -2.6 -5 L -1 -5.9 Q 1.3 -6.8 2.5 -4.6 L 3.7 -3.6 L 3.0 -3.1 L 3 -1.5 Q 2 .4 1 .4 L 1 1.8 Z",
      girl.blend(2, 4, 0.5),
      "skin",
      0.74,
    );
    girl.path(
      "M -3.4 1 Q -5.0 -2 -3.8 -5.5 Q -1.5 -8.6 1.7 -6.2 L 2.4 -5.1 Q -.5 -5.6 -1 -3.2 L -1.7 .8 Z",
      girl.ink(1, 0.64),
      "fur",
    );
    const sprig = p.pose(side * 31.5, -15, 0, 0, 0, side, 1);
    sprig.trace("M -3 8 Q 2 3 1 -5 Q .5 -8 -2 -10", sprig.ink(3, 0.84));
    for (let i = 0; i < 3; i++)
      sprig.stroke(
        [
          [1, 3 - i * 3],
          [3.5, 0.4 - i * 3],
        ],
        sprig.ink(3, 0.86),
      );
  }
}

export function openBox(p: FigurePress, time: number) {
  const { left, right, top, bottom } = p.bounds();
  const cut = (x: number) => 41 - x * 0.07;
  if (bottom > cut(right)) {
    p.polygon(
      [
        [left, cut(left)],
        [right, cut(right)],
        [right, bottom],
        [left, bottom],
      ],
      p.ink(1, 0.39),
      "linen",
      0.38,
    );
    for (let y = 49; y < bottom + 18; y += 15) {
      for (let x = Math.floor(left / 24) * 24; x < right; x += 24) {
        const k = x + (Math.floor(y / 15) % 2) * 12,
          v = y - 0.07 * k;
        p.stroke(
          [
            [k - 3.3, v],
            [k, v - 1.3],
            [k + 3.3, v],
            [k, v + 1.3],
            [k - 3.3, v],
          ],
          p.ink(1, 0.61),
        );
      }
    }
  }
  for (let y = Math.floor(top / 23) * 23; y < bottom; y += 23) {
    const sheen = 0.24 + 0.055 * Math.cos((time * TAU) / 20 + y);
    p.stroke(
      [
        [left, y + 4],
        [right, y - 9],
      ],
      p.ink(1, sheen),
    );
  }
  for (let x = Math.floor(left / 5) * 5; x < right; x += 5) {
    const y = 45 - 0.06 * x;
    p.stroke(
      [
        [x, y],
        [x + 2, y + 1.3],
        [x + 5, y - 0.3],
      ],
      p.ink(1, 0.69),
    );
  }
  p.oval(3, 35, 58, 5.3, p.ink(0, 0.29), "linen", 0.27);
  const reach = lidAngle(time);
  if (reach <= 0) paintLid(p, reach);
  p.path(
    "M -51 -14 L 47 -12 L 61 5 L 54 24 L -45 34 L -59 17 Z",
    p.ink(1, 0.82),
    "wood",
    0.68,
  );
  p.path(
    "M -51 -13 L 47 -11 L 59 4 L -42 14 L -59 2 Z",
    p.ink(2, 1.0),
    "wood",
    0.67,
  );
  p.path(
    "M -49 -10 L 45 -8.5 L 52 3 L -42 10 L -54 2 Z",
    p.ink(0, 0.53),
    "linen",
    0.48,
  );
  p.path("M -42 15 L 60 5 L 54 24 L -45 33 Z", p.ink(1, 1.03), "wood", 0.71);
  p.trace("M -42 18 L 58 8 M -43 30 L 54 21", p.ink(2, 0.92));
  for (let n = 0; n < 23; n++) {
    const x = -40 + n * 4.12,
      y = 26 - (x + 40) * 0.095;
    p.stroke(
      [
        [x - 1.2, y],
        [x, y - 0.7],
        [x + 1.2, y],
      ],
      p.ink(3, 0.73),
    );
  }
  p.path(
    "M -.5 12 L 9 11.1 L 8.5 15.4 L 4.4 17.4 L .1 16 Z",
    p.ink(3, 1.01),
    "glaze",
    0.67,
  );
  p.fleck(4.5, 14.3, ":", p.ink(1, 0.69));
  for (const x of [-34, 31])
    p.stroke(
      [
        [x, -12],
        [x + 6.2, -11.9],
      ],
      p.ink(3, 1.1),
    );
  const key = p.pose(56, 11);
  key.stroke(
    [
      [0.3, 0],
      [9.8, 1],
    ],
    key.ink(3, 0.96),
  );
  rim(key, 12.3, -0.4, 2.65, 2.05, key.ink(3, 1.07));
  rim(key, 12.3, 3.1, 2.65, 2.05, key.ink(3, 0.96));
}

function cylinderAngle(time: number, pace: number) {
  const delta = time - 11.5;
  return (delta * TAU) / 4 + (pace - 0.5) * 2.6 * Math.sin((delta * TAU) / 20);
}

export function pinCylinder(p: FigurePress, angle: number) {
  p.path(
    "M -39 -4.4 L 19 -6.3 Q 25 -5.7 25 -.5 Q 25 3 20.5 3.8 L -37.4 6 Z",
    p.ink(3, 0.87),
    "glaze",
    0.76,
  );
  p.oval(-37.9, 0.65, 3.4, 5.4, p.ink(2, 0.8), "glaze", 0.68);
  rim(p, -37.9, 0.65, 3.4, 5.4, p.ink(3, 1.07));
  p.trace("M -34 -3.8 L 18 -5.4 M -34 4.3 L 18 2.5", p.ink(3, 1.06));
  for (let i = 0; i < 14; i++) {
    const x = -30 + i * 3.7,
      phase = angle + (i === 8 || i === 9 ? 0 : hash(i, 3, 7) * TAU);
    for (let j = 0; j < 2; j++) {
      const a = phase + j * Math.PI,
        visibility = Math.sin(a + 0.78);
      if (visibility < -0.15) continue;
      const y = 4.4 * Math.cos(a) - 0.035 * (x + 30);
      p.stroke(
        [
          [x, y],
          [x + 0.72, y + 1.2],
        ],
        p.ink(4, 0.72 + 0.31 * Math.max(0, visibility)),
      );
    }
  }
  p.path(
    "M -27 11 L 26 7.1 L 30 10.8 L -24 15 Z",
    p.ink(0, 0.93),
    "glaze",
    0.65,
  );
  p.trace("M -25 13.6 L 28 9.5", p.ink(4, 0.76));
}

export function ringDuet(
  p: FigurePress,
  time: number,
  angle: number,
  resonance: number,
) {
  const repaired = beat(time, 8.2, 11.45);
  const since = ((((angle % TAU) + TAU) % TAU) * 4) / TAU;
  for (let i = 0; i < 14; i++) {
    const x = -27.5 + i * 3.7,
      y = 11.55 - i * 0.278;
    const length = 8.4 + (i % 3) * 0.43;
    const important = i === 8 || i === 9,
      growth = i === 8 ? repaired : 1;
    if (growth < 0.025) continue;
    const vib =
      important && time >= 11.45
        ? Math.sin(since * (i === 8 ? 22 : 18) + 0.7) *
          Math.exp(-since * (i === 8 ? 2.2 : 3.1)) *
          (1.1 + 2.9 * resonance)
        : 0.36 * Math.sin(angle + i);
    const contact = important
      ? 1.2 * Math.pow(Math.max(0, Math.cos(angle)), 12)
      : 0;
    const tx = x + (-4.1 + vib) * growth,
      ty = y - (length + contact) * growth;
    p.polygon(
      [
        [x, y],
        [x + 1.6, y],
        [tx + 1.15, ty],
        [tx, ty],
      ],
      p.ink(i === 8 ? 4 : 0, i === 8 ? 1.08 : 1.21),
      "glaze",
      0.78,
    );
    p.stroke(
      [
        [x + 0.3, y],
        [tx + 0.2, ty],
      ],
      p.ink(4, important ? 0.99 : 0.77),
    );
    if (i === 8 && repaired < 0.989) {
      const loose = 1 - repaired;
      p.stroke(
        [
          [tx, ty],
          [tx - 2 * loose, ty - 1.1],
          [tx - 4.5 * loose, ty - 2.3],
          [tx - 7.2 * loose, ty - 2.4],
          [tx - 9.6 * loose, ty - 3.7],
        ],
        p.ink(4, 0.83),
      );
    }
    if (important && growth > 0.98 && since < 0.55 && time > 11.4) {
      p.fleck(tx + 0.7, ty, i === 8 ? "*" : "'", p.ink(4, 1.13));
    }
  }
}

export function renderPocketDuet(scene: Scene) {
  const tall = portrait(scene),
    time = clock(scene);
  const p = FigurePress.frame(scene, tall ? 145 : 161, tall ? 161 : 108, 1, -9);
  const angle = cylinderAngle(time, scene.value.cylinderPace / 100);
  openBox(p, time);
  pinCylinder(p, angle);
  ringDuet(p, time, angle, scene.value.resonance / 100);
  const reach = lidAngle(time);
  if (reach > 0) paintLid(p, reach);
}
