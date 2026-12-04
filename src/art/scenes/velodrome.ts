import { clamp, TAU, type Scene } from "../grid";
import { FigurePress } from "./figurePress";
import { smooth } from "./landscapePaper";
import { bendJoint } from "./limbPose";

function bankRise(x: number) {
  return -0.0013 * x * x - 0.012 * x;
}

export function bankBoards(
  track: FigurePress,
  view: FigurePress,
  distance: number,
) {
  const bounds = view.bounds();
  const corners = [
    [bounds.left, bounds.top],
    [bounds.right, bounds.top],
    [bounds.left, bounds.bottom],
    [bounds.right, bounds.bottom],
  ];
  const local = corners.map(([x, y]) => track.local(...view.point(x, y)));
  const left = Math.min(...local.map((point) => point[0])) - 5;
  const right = Math.max(...local.map((point) => point[0])) + 5;
  const top = Math.min(...local.map((point) => point[1])) - 4;
  const bottom = Math.max(...local.map((point) => point[1])) + 7;
  const segments = Math.ceil((right - left) / 6);
  const xs = Array.from(
    { length: segments + 1 },
    (_, i) => left + ((right - left) * i) / segments,
  );
  for (let y = Math.floor(top / 5) * 5; y < bottom + 25; y += 5) {
    const surface = y > -31;
    const seam = xs.map((x): [number, number] => [x, y + bankRise(x)]);
    track.stroke(seam, track.ink(surface ? 1 : 0, surface ? 0.43 : 0.18));
    if (surface) {
      const stagger = ((y / 5) % 3) * 21 - distance;
      for (
        let j = Math.ceil((left - stagger) / 76);
        j <= (right - stagger) / 76;
        j++
      ) {
        const x = stagger + 76 * j;
        track.stroke(
          [
            [x, y + bankRise(x)],
            [x + 0.3, y + 4 + bankRise(x + 0.3)],
          ],
          track.ink(1, 0.32),
        );
      }
    }
  }
  for (const [y, slot, light] of [
    [-32, 0, 0.76],
    [-30.5, 0, 0.53],
    [-5, 3, 0.6],
    [12, 0, 0.7],
    [26, 1, 0.4],
  ]) {
    track.stroke(
      xs.map((x) => [x, y + bankRise(x)]),
      track.ink(slot, light),
    );
  }
  const bar = -41;
  track.stroke(
    xs.map((x) => [x, bar + bankRise(x)]),
    track.ink(0, 0.61),
  );
  for (
    let i = Math.ceil((left + distance) / 17);
    i <= (right + distance) / 17;
    i++
  ) {
    const x = i * 17 - distance;
    track.stroke(
      [
        [x, bar + bankRise(x)],
        [x, -32 + bankRise(x)],
      ],
      track.ink(0, 0.47),
    );
  }
  const stripe = 4 - (distance % 126);
  for (
    let j = Math.ceil((left - stripe - 18) / 126);
    j <= (right - stripe + 18) / 126;
    j++
  ) {
    const x = stripe + j * 126;
    track.stroke(
      [
        [x - 9, -30 + bankRise(x - 9)],
        [x + 8, 26 + bankRise(x + 8)],
      ],
      track.ink(4, 0.61),
    );
    track.stroke(
      [
        [x - 8.3, -30 + bankRise(x - 8.3)],
        [x + 8.8, 26 + bankRise(x + 8.8)],
      ],
      track.ink(0, 0.49),
    );
  }
}

export function laceWheel(bike: FigurePress, cx: number, phase: number) {
  const radius = 4.9;
  const rim = Array.from({ length: 25 }, (_, i): [number, number] => [
    cx + radius * Math.cos((i * TAU) / 24),
    radius * Math.sin((i * TAU) / 24),
  ]);
  bike.stroke(rim, bike.ink(0));
  bike.stroke(rim.slice(11, 21), bike.ink(4, 0.95));
  for (let n = 0; n < 3; n++) {
    const a = phase + (n * TAU) / 3;
    bike.stroke(
      [
        [cx, 0],
        [cx + radius * 0.85 * Math.cos(a), radius * 0.85 * Math.sin(a)],
      ],
      bike.ink(0, 0.65),
    );
  }
  bike.fleck(cx, 0, "o", bike.ink(2));
}

function pursuitRider(p: FigurePress, identity: number, phase: number) {
  const jersey = identity === 0 ? p.ink(3) : p.blend(3, 1, identity * 0.14);
  laceWheel(p, -6.7, phase);
  laceWheel(p, 7.7, phase);
  p.stroke(
    [
      [-6.7, 0],
      [-3.5, -6.2],
      [6, -6.4],
      [0.3, 0],
      [-6.7, 0],
    ],
    p.ink(2),
  );
  p.stroke(
    [
      [0.3, 0],
      [-3.5, -6.2],
      [-4.5, -7.6],
    ],
    p.ink(4, 0.89),
  );
  p.stroke(
    [
      [7.7, 0],
      [5.7, -7.8],
      [7.5, -7.8],
      [8.4, -7.1],
    ],
    p.ink(4, 0.93),
  );
  p.stroke(
    [
      [-6.1, -7.8],
      [-3, -7.8],
    ],
    p.ink(0),
  );
  for (const reverse of [Math.PI, 0]) {
    const spin = phase * 0.5 + reverse;
    const cx = 0.3 + 2.2 * Math.cos(spin),
      cy = 2.2 * Math.sin(spin);
    const ankleX = cx - 1.1,
      ankleY = cy - 0.6;
    const { x: kneeX, y: kneeY } = bendJoint(
      -3.7,
      -9,
      ankleX,
      ankleY,
      6.35,
      6.05,
      -1,
    );
    const ink = reverse ? p.ink(0, 0.77) : p.ink(2);
    p.polygon(
      [
        [-4.8, -8.8],
        [-2.4, -9.2],
        [kneeX + 1, kneeY],
        [kneeX - 0.6, kneeY + 1],
      ],
      ink,
      "cloth",
    );
    const shin = p.pose(
      kneeX,
      kneeY,
      Math.atan2(ankleY - kneeY, ankleX - kneeX),
    );
    shin.path(
      "M -.45 -.47 Q .9 -.94 2.2 -.75 L 5.9 -.26 L 6.1 .18 L 5.45 .43 L 2.25 .64 Q .65 1.05 -.35 .56 Z",
      ink,
      "skin",
      0.67,
    );
    const shoe = p.pose(cx, cy, 0.18 * Math.cos(spin));
    shoe.path(
      "M -1.65 -.98 L -.86 -1.12 L .08 -.52 L 1.45 -.23 Q 1.9 -.1 1.7 .36 L -.55 .44 L -1.74 .18 Z",
      reverse ? p.ink(0, 0.84) : p.blend(2, 4, 0.56),
      "glaze",
    );
  }
  p.path(
    "M -5 -9 Q -5.6 -10.2 -4.6 -12 Q -1.7 -15.8 2.4 -15.5 L 4.8 -14.5 L 5.7 -12.8 L 3.5 -12.2 L -.6 -11 L -2.4 -8.6 Z",
    jersey,
    "cloth",
    0.8,
  );
  p.trace("M -4.8 -11.5 Q -2.4 -14.9 1.5 -15", p.ink(2, 1.08));
  p.path(
    "M 2.1 -14.6 Q 4 -15.3 5 -13 L 5.7 -10.5 L 3.7 -10.1 Z",
    identity === 0 ? p.ink(4, 1.08) : jersey,
    "cloth",
  );
  p.stroke(
    [
      [4.6, -11.7],
      [5.6, -9.2],
      [8.4, -8.5],
      [8.3, -7.3],
    ],
    p.ink(identity === 0 ? 4 : 2, 0.94),
  );
  p.oval(8.2, -7.55, 0.64, 0.55, p.ink(2, 0.95), "skin");
  p.path(
    "M 3.3 -15.4 L 6.4 -16.1 Q 7.5 -15.9 7.5 -15.2 L 8.1 -14.7 L 7.65 -14.5 L 7.5 -13.7 Q 7.2 -13.3 6.45 -13.45 L 5.45 -13.8 L 4.58 -12.85 L 3.32 -13.52 L 4.15 -14.6 Z",
    p.ink(2),
    "skin",
  );
  p.path(
    "M 2.9 -15.4 Q 3.4 -18 6.1 -17.6 Q 7.8 -17.2 8.3 -16 L 6.6 -15.5 L 4.6 -15 Z",
    jersey,
    "glaze",
  );
  p.trace("M 3.7 -16.7 Q 5.3 -18.1 7.1 -16.9", p.ink(4, 0.95));
}

export function exchangeLead(
  track: FigurePress,
  scene: Scene,
  distance: number,
) {
  const elapsed = scene.time - 5;
  const turn = Math.floor(elapsed / 10);
  const t = elapsed - turn * 10;
  const pass = smooth((t - 0.7) / 5.9);
  const climb = smooth(t / 2.3) * (1 - smooth((t - 5.45) / 2.05));
  const space = 24.7 + scene.value.spacing * 0.09;
  const height = 19 + scene.value.height * 0.19;
  for (let rank = 0; rank < 4; rank++) {
    const identity = (((turn + rank) % 4) + 4) % 4;
    const x = (1.5 - rank + (rank === 0 ? -3 : 1) * pass) * space;
    const riding = 0.38 * Math.sin(identity + scene.time * 0.65);
    const y = 7 + bankRise(x) - riding - (rank === 0 ? height * climb : 0);
    const body = track.pose(x, y, Math.atan(-0.0026 * x - 0.012));
    pursuitRider(body, identity, distance / 4.9 + identity * 1.3);
  }
}

export function renderVelodrome(s: Scene) {
  const aspect = (s.grid.cols * s.grid.dx) / (s.grid.rows * s.grid.dy);
  const tall = clamp((1.6 - aspect) / 1.05);
  const frame = FigurePress.frame(s, 149 - 38 * tall, 83 + 60 * tall, 0, -10);
  const track = frame.pose(0, 0, -0.12 - 0.72 * tall);
  const distance = (s.time - 12.5) * 12.6;
  bankBoards(track, frame, distance);
  exchangeLead(track, s, distance);
}
