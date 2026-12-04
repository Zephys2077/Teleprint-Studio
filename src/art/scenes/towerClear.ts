import { clamp, hash, light, mark, mix, type Scene } from "../grid";
import { FigurePress } from "./figurePress";
import { cycleSince, smooth } from "./landscapePaper";

function launchPose(scene: Scene) {
  const t = cycleSince(scene.time, 0, 20);
  const firstRise = 12 * smooth((t - 6) / 4.5);
  const climb =
    (68 + scene.value.climbDistance * 0.46) * clamp((t - 10.5) / 8.5) ** 1.4;
  return {
    t,
    lift: firstRise + climb,
    heat: smooth((t - 3.2) / 3.4) * (1 - smooth((t - 16.5) / 3.5)),
  };
}

function lightApron(scene: Scene, p: FigurePress) {
  const b = p.bounds();
  const horizon = 76;
  p.stroke(
    [
      [b.left, horizon + 1],
      [b.right, horizon + 1],
    ],
    p.ink(0, 0.45),
  );
  const first = Math.floor(b.left / 12);
  for (let n = first; n < b.right / 12; n++) {
    const x = n * 12 + hash(n, 7, scene.seed) * 3;
    const h = 2 + 2 * hash(n, 2, scene.seed);
    const ink = p.ink(n % 4 === 0 ? 2 : 1, 0.68);
    p.stroke(
      [
        [x, horizon],
        [x, horizon - h],
      ],
      p.ink(0, 0.43),
    );
    p.fleck(x, horizon - h, "*", ink);
    for (let r = 0; r < 3; r++) {
      p.fleck(
        x + Math.sin(0.78 * scene.time + n + r) * 0.5,
        81 + r * 2.3,
        "-",
        light(ink, 0.47 - r * 0.08),
      );
    }
  }
  const { grid } = scene;
  grid.each((x, y, i, j) => {
    if (hash(i, j, scene.seed + 32) < 0.987) return;
    const [, v] = p.local(x, y);
    if (v < horizon - 9)
      grid.cell(
        i,
        j,
        ".",
        p.ink(0, 0.32 + 0.16 * Math.cos(scene.time * 0.4 + i)),
      );
    else if (v > 83) grid.cell(i, j, "-", p.ink(0, 0.39));
  });
}

export function serviceTower(p: FigurePress) {
  for (const x of [21, 23.5, 33.5, 36])
    p.stroke(
      [
        [x, 31],
        [x, 80],
      ],
      p.ink(1, 0.82),
    );
  for (let i = 0; i < 7; i++) {
    const y = 31 + i * 7;
    p.stroke(
      [
        [20, y],
        [37.8, y],
      ],
      p.ink(3, 0.84),
    );
    p.stroke(
      [
        [23.5, y + 0.6],
        [33, y + 6.5],
      ],
      p.ink(1, 0.91),
    );
    p.stroke(
      [
        [33, y + 0.6],
        [23.5, y + 6.5],
      ],
      p.ink(0, 0.67),
    );
  }
  p.trace("M 21 31 L 23 23 L 24 31 M 36 34 L 47 39 L 47 40 L 36 37", p.ink(1));
  p.fleck(23, 22.7, "+", p.ink(2));
}

export function raiseRocket(scene: Scene, p: FigurePress) {
  const { lift, t, heat } = launchPose(scene);
  const exposure = smooth(t / 1.75) * (1 - smooth((t - 18.0) / 2));
  if (exposure < 0.01) return;
  const rocket = p.pose(53, 43 - lift);
  const ink = (slot: number, level = 1) => rocket.ink(slot, exposure * level);
  rocket.path(
    "M 0 0 Q 2 2 3.7 8 L 3.7 31 L 2.5 35 L -2.5 35 L -3.7 31 L -3.7 8 Q -2 2 0 0 Z",
    ink(3),
    "glaze",
    0.74,
  );
  rocket.path(
    "M 2 5 L 3.7 9 L 3.7 31 L 2.5 34 L 1.4 33 Z",
    ink(1, 0.9),
    "glaze",
  );
  rocket.path(
    "M -3.3 28 L -5.4 31 L -6 35 L -3.4 34 Z M 3.3 28 L 5.3 31 L 6 35 L 3.4 34 Z",
    ink(1),
    "glaze",
  );
  rocket.path("M -2.1 34.5 L 2.1 34.5 L 3 37 L -3 37 Z", ink(2), "glaze");
  rocket.trace("M -2.9 8 L -2.9 27", ink(4));
  for (const y of [10, 18, 30])
    rocket.stroke(
      [
        [-3.1, y],
        [3.1, y],
      ],
      ink(0, 0.8),
    );
  rocket.polygon(
    [
      [-2.2, 20],
      [1.6, 20],
      [1.6, 22.5],
      [-2.2, 22.5],
    ],
    ink(2),
    "cloth",
  );
  if (heat < 0.01) return;
  const length = Math.min(49, lift + 2);
  const fan = 2.8 + scene.value.climbDistance * 0.054;
  for (let strand = -6; strand <= 6; strand++) {
    const u = strand / 6,
      shade = 1 - Math.abs(u);
    const stream = mix(ink(2, 0.8), ink(4), shade);
    const end = length * (0.66 + 0.34 * shade);
    for (let distance = 0; distance < end; distance += 0.6) {
      const q = distance / end;
      const x =
        u * (1.8 + q * q * fan * heat) +
        q * Math.sin(distance * 0.57 - t * 5.4 + u) * 0.74;
      rocket.fleck(
        x,
        37 + distance,
        mark(".:+=|X@", 0.94 - q * 0.6 - Math.abs(u) * 0.22),
        light(stream, heat * (1 - q * 0.51)),
      );
    }
  }
}

export function rollExhaust(scene: Scene, p: FigurePress) {
  const { time, value, grid } = scene;
  const { heat, t } = launchPose(scene);
  const reach = 12 + (18 + value.exhaustSpread * 0.55) * heat;
  const sky = p.point(0, 60)[1],
    ground = p.point(0, 85)[1];
  const x0 = p.point(53 - reach, 0)[0],
    x1 = p.point(53 + reach, 0)[0];
  grid.region(x0, sky, x1, ground, (wx, wy, i, j) => {
    const [x, y] = p.local(wx, wy);
    const offset = x - 53,
      distance = Math.abs(offset) / reach;
    if (distance >= 1 || y > 84) return;
    const spacing = 5.2 + heat * 2.8;
    const travel = Math.abs(offset) / spacing - t * 0.4;
    const closest = Math.floor(travel);
    let tone = 0;
    for (let n = closest - 1; n <= closest + 1; n++) {
      const centre = (n + t * 0.4) * spacing;
      const width = (3.3 + heat * 8.2) * Math.sqrt(1 - distance);
      const offsetX = (Math.abs(offset) - centre) / width;
      const centreY =
        83 -
        (1 - distance) *
          heat *
          (3.5 + 2.9 * Math.sin(n * 1.9 + Math.sign(offset)));
      const offsetY = (y - centreY) / (width * (0.68 + 0.22 * Math.cos(n + 2)));
      const cross = 1 - offsetX * offsetX - offsetY * offsetY;
      if (cross <= 0) continue;
      const round = Math.sqrt(cross);
      const grazing = clamp(
        0.42 -
          offsetY * 0.56 -
          Math.sign(offset) * offsetX * 0.17 +
          0.14 * round,
      );
      const wisp = 0.065 * Math.sin(round * 11 + offsetX * 2.9 - time * 0.8);
      tone = Math.max(tone, (grazing + wisp) * clamp(cross * 9));
    }
    if (tone <= 0.04) return;
    const rim = mix(scene.colors[1], scene.colors[3], heat * (1 - distance));
    grid.cell(
      i,
      j,
      mark(".,:;=+txo%@", tone),
      light(rim, (0.55 + 0.45 * heat) * (0.24 + tone * 0.82)),
    );
  });
}

export function renderTowerClear(scene: Scene) {
  const press = FigurePress.frame(scene, 65, 93, 45, 48);
  lightApron(scene, press);
  serviceTower(press);
  raiseRocket(scene, press);
  rollExhaust(scene, press);
}
