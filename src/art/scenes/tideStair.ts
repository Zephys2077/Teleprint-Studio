import { TAU, clamp, light, type Scene } from "../grid";
import { portraitInks } from "../fourthPortraits";
import { tideStairPlate as plate } from "../plates/tideStairPlate";
import { between, ease, PortraitPaper, type InkPath } from "./portraitPaper";
import { bendJoint } from "./limbPose";

const tread: InkPath[] = [
  [
    "M -48 2 Q -29 -5 -13 -5 L 38 -6 Q 48 -5 54 -2 Q 32 3 29 12 C 26 28 12 34 -10 31 Q -27 26 -43 34 Q -35 21 -24 19 Q -8 15 -12 8 Q -28 7 -48 9 Z",
    0x6aa5a2,
  ],
  ["M -48 2 Q -29 -5 -13 -5 L 38 -6 Q 48 -5 54 -2", 0, 0xe6e2bd, 6],
  ["M -27 26 Q 1 25 13 11", 0, 0xb0cfc2, 3],
  ["M 27 28 Q 38 21 42 14", 0, 0xb0cfc2, 3],
];

const leftCliff = plate.headlands.slice(0, 2);
const rightCliff = plate.headlands.slice(2);
const wash: InkPath[] = [
  [
    "M 0 3 C 34 13 78 -11 106 -13 Q 132 -15 147 0 Q 126 -9 115 3 C 101 20 124 23 134 10 Q 126 34 98 24 Q 89 18 94 9 Q 56 27 0 12 Z",
    0x53858a,
  ],
  ["M 0 5 C 43 12 80 -13 107 -13 Q 128 -14 140 -4", 0, 0xabc8bd, 4],
];
const birds: InkPath[] = [
  [
    "M 0 3 Q -12 -13 -29 -8 Q -21 -16 -10 -10 L 0 -2 Q 13 -17 31 -18 Q 14 -11 3 4 Z",
    0x9caead,
  ],
];

export function shore(p: Pick<PortraitPaper, "compact">) {
  const c = p.compact;
  return {
    leftX: 247 + 72 * c,
    leftY: 318 + 143 * c,
    rightX: 795 - 74 * c,
    rightY: 243 - 192 * c,
    count: Math.round(6 + 4 * c),
  };
}
function treadHeight(u: number, rise: number, p: PortraitPaper) {
  const { leftY, rightY } = shore(p);
  return (
    leftY + (rightY - leftY) * u + Math.sin(u * Math.PI) * (11 - 22 * rise)
  );
}
function footHeight(x: number, rise: number, p: PortraitPaper, level: boolean) {
  const { leftX, leftY, rightX, rightY, count } = shore(p);
  if (x > rightX) return rightY - (x - rightX) * 0.22;
  if (x < leftX) return leftY - (leftX - x) * 0.1;
  const u = (x - leftX) / (rightX - leftX);
  const step = Math.min(count - 1, Math.floor(u * count));
  return treadHeight(level ? (step + 0.5) / count : u, rise, p);
}

export function cutHeadlands(p: PortraitPaper, swell: number) {
  const c = p.compact,
    t = p.t,
    { leftX, leftY, rightX, rightY } = shore(p);
  p.horizon(0x335c68, 0x3f5363, true, -192 * c);
  p.paint(plate.clouds, { x: 17 * Math.sin((t * TAU) / 20), y: -145 * c });
  if (c > 0.2)
    p.paint(plate.clouds, {
      x: -13,
      y: p.top + 62,
      pivotX: 500,
      pivotY: 109,
      scaleX: 0.87,
      scaleY: 0.67,
      shade: 0.84,
    });
  const horizon = 300 - 201 * c;
  const gap = p.right - p.left;
  for (let row = 0; horizon + row * 25 < p.bottom + 9; row++) {
    const y = horizon + row * 25;
    for (let n = 0; n < 4; n++) {
      const x =
        p.left +
        ((n + 0.08 + 0.13 * Math.sin(row * 3.1 + n)) * gap) / 4 +
        15 * Math.sin((t * TAU) / 10 + row * 0.57 + n);
      const a =
        y + (2.5 + 4 * swell) * Math.sin((t * TAU) / 5 + x * 0.019 + row);
      p.line(
        x,
        a,
        x + 12 + 7 * Math.cos(n + row) + 11 * swell,
        a + 2 * Math.sin(row + 1.8 * n),
        1.7,
        light(p.scene.colors[1], 0.63 + 0.18 * Math.sin(x * 0.03 + row)),
      );
    }
  }
  p.paint(leftCliff, {
    x: leftX - 247,
    y: leftY - 318,
    pivotX: 247,
    pivotY: 318,
    scaleX: 1 + 0.82 * c,
    scaleY: 1 + 0.97 * c,
  });
  p.paint(rightCliff, {
    x: rightX - 795,
    y: rightY - 243,
    pivotX: 795,
    pivotY: 243,
    scaleX: 1 + 0.62 * c,
    scaleY: 1 + 0.78 * c,
  });
  for (let i = 0; i < 4; i++) {
    const x =
      p.left +
      gap * (0.17 + 0.18 * i) +
      21 * Math.sin((TAU * t) / 20 + i * 1.21);
    const y =
      horizon - 148 - 38 * (i % 2) + 13 * Math.sin((TAU * t) / 10 + i) - 45 * c;
    const k = (0.31 + 0.11 * (i % 3)) * (1 + 0.25 * c);
    p.paint(birds, {
      x,
      y,
      scaleX: k,
      scaleY: k * (0.9 + 0.34 * Math.cos((TAU * t) / 4 + i)),
      shade: 0.7 + i * 0.065,
    });
  }
}

export function raiseTreads(p: PortraitPaper, rise: number, swell: number) {
  const { leftX, rightX, count } = shore(p),
    c = p.compact;
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count,
      x = leftX + (rightX - leftX) * u,
      top = treadHeight(u, rise, p);
    const sea =
      390 + 102 * c + (6 + 12 * swell) * Math.sin((TAU * p.t) / 5 + i * 0.82);
    const passed = 5.1 + (1 - u) * 11.25 + 1.22;
    const raised = between(
      p.t,
      2.35 + (1 - u) * 3.8,
      4.8 + (1 - u) * 3.5,
      passed,
      passed + 1.5,
    );
    const y = sea + (top - sea) * raised;
    const width = (rightX - leftX) / count / 96;
    p.paint(tread, {
      x,
      y: y + 5,
      scaleX: width * (0.76 + 0.24 * raised),
      scaleY: (0.13 + 0.87 * raised) * (1 + 0.62 * c),
      shade: 0.57 + 0.43 * raised,
    });
    if (raised > 0.03 && raised < 0.99)
      p.line(
        x + 6,
        y + 13,
        x + 1,
        y + 14 + (sea - y) * 0.55,
        2.4,
        light(p.scene.colors[1], 0.85),
      );
  }
}

function heel(
  p: PortraitPaper,
  x: number,
  y: number,
  k: number,
  hipX: number,
  hipY: number,
  near: boolean,
) {
  const pigment = p.ink(near ? 0xf2cfac : 0x9d857b);
  const { x: kneeX, y: kneeY } = bendJoint(
    hipX,
    hipY,
    x,
    y - 2 * k,
    15.5 * k,
    15 * k,
    1,
  );
  p.line(hipX, hipY, kneeX, kneeY, 3.6 * k, pigment);
  p.line(kneeX, kneeY, x, y - 2 * k, 3.3 * k, pigment);
  p.line(x, y - 2 * k, x - 8 * k, y - 2 * k, 3.2 * k, pigment);
}

export function takeWeight(p: PortraitPaper, rise: number) {
  const { leftX, rightX } = shore(p),
    c = p.compact,
    t = p.t,
    begin = rightX + 40,
    end = leftX - 30;
  const gait = clamp((t - 5.1) / 0.45, 0, 25),
    step = Math.min(24, Math.floor(gait)),
    swing = gait - step;
  const mark = (i: number) =>
    i < 0 ? begin + 14 : begin + (end - begin) * clamp(i / 25);
  const stance = mark(step),
    rear = mark(step - 1),
    next = mark(step + 1),
    stepT = ease(0, 1, swing);
  let footA = stance,
    footB = rear + (next - rear) * stepT;
  let yA = footHeight(stance, rise, p, true),
    yB =
      footHeight(rear, rise, p, true) +
      (footHeight(next, rise, p, true) - footHeight(rear, rise, p, true)) *
        stepT -
      (10 + 9 * c) * Math.sin(swing * Math.PI);
  if (t < 5.1) {
    footA = begin;
    footB = mark(-1);
    yA = footHeight(footA, rise, p, false);
    yB = footHeight(footB, rise, p, false);
  } else if (t > 16.35) {
    const leaving = t < 18.4;
    const move = leaving ? ease(16.35, 18.4, t) : ease(18.4, 20, t);
    const x = leaving
      ? (mark(24) + end) / 2 - (end - p.left + 175) * move
      : p.right + 155 + (begin + 7 - p.right - 155) * move;
    const startX = leaving ? (mark(24) + end) / 2 : begin + 7;
    const stride = leaving ? (mark(24) - end) / 2 : -7;
    const phase = (x - startX) / 18;
    footA = x + stride * Math.cos(phase);
    footB = x - stride * Math.cos(phase);
    yA =
      footHeight(footA, rise, p, false) - 7 * Math.max(0, Math.sin(phase)) ** 2;
    yB =
      footHeight(footB, rise, p, false) -
      7 * Math.max(0, -Math.sin(phase)) ** 2;
  }
  const x = (footA + footB) / 2;
  const k = 1.2 + c * (0.86 + 0.32 * clamp((rightX - x) / (rightX - leftX)));
  const hipY =
    footHeight(x, rise, p, false) - (24 + 2.2 * Math.sin(gait * Math.PI)) * k;
  heel(p, footB, yB, k, x + 3 * k, hipY, step % 2 === 0);
  heel(p, footA, yA, k, x - 3 * k, hipY, step % 2 !== 0);
  const pose = {
    x: x - 839,
    y: hipY - 217,
    pivotX: 839,
    pivotY: 217,
    scaleX: k,
    scaleY: k,
  };
  p.paint(plate.walker, pose);
  p.paint(plate.satchel, pose);
}

export function renderTideStair(s: Scene) {
  const p = new PortraitPaper(s, portraitInks.tideStair);
  const c = p.compact,
    t = p.t,
    rise = s.value.treadRise / 100,
    swell = s.value.seaSwell / 100;
  p.night(0, 1);
  cutHeadlands(p, swell);
  raiseTreads(p, rise, swell);
  const k = 1 + 1.23 * c,
    offsetX = 83 * c,
    offsetY = 143 * c;
  function cloak(
    layer: readonly InkPath[],
    px: number,
    py: number,
    angle: number = 0,
  ) {
    p.paint(layer, {
      x: offsetX + (px - 166) * (k - 1),
      y: offsetY + (py - 300) * (k - 1),
      pivotX: px,
      pivotY: py,
      degrees: angle,
      scaleX: k,
      scaleY: k,
    });
  }
  cloak(plate.witch, 166, 300);
  cloak(plate.scarf, 171, 210, (3 + 3 * swell) * Math.sin((TAU * t) / 4));
  cloak(plate.witchHat, 166, 300);
  cloak(plate.sleeve, 184, 224, 25 - 31 * between(t, 2, 5, 15.5, 17.9));
  cloak(plate.pleat, 166, 300);
  takeWeight(p, rise);
  const base = 445 + 75 * c;
  for (let j = 0; base + j * 125 < p.bottom + 75; j++) {
    for (let i = 0; i < 4; i++) {
      const phase = (TAU * t) / 5 + i + j * 1.13;
      const x =
        p.left + (p.right - p.left) * (0.26 * i - 0.02) + 21 * Math.sin(phase);
      const y =
        base + j * 125 + 35 * Math.cos(i * 3.75 + j) + 7 * Math.cos(phase);
      const scale =
        (0.69 + 0.31 * Math.sin(i * 2.3 + j)) *
        (1 + j * 0.23) *
        (1 + 0.25 * swell);
      p.paint(wash, {
        x,
        y,
        scaleX: scale,
        scaleY: scale * (0.78 + 0.2 * Math.sin(phase)),
        shade: 0.8 + 0.14 * Math.cos(phase),
      });
    }
  }
  p.finish();
}
