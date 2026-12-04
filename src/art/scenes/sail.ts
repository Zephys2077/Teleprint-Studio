import { clamp, hash, light, mark, mix, TAU, type Scene } from "../grid";
import {
  contour,
  engrave,
  silhouette,
  type Pigment,
  type Point,
} from "./etching";

interface Berth {
  x: number;
  y: number;
  roll: number;
}

function waveAt(x: number, time: number) {
  const phase =
    x * 0.071 - time * 0.78 + 0.23 * Math.sin(time * 0.28 - x * 0.031);
  return (
    0.38 * Math.cos(phase) +
    0.18 * Math.cos(phase * 2 + 0.45) +
    1.38 * passingCrest(x, time)
  );
}

function passingCrest(x: number, time: number) {
  const cycles = (time - 9) / 14 - (x - 16) / 196;
  const distance = (cycles - Math.round(cycles)) * 196;
  return Math.exp(-((distance / 12.6) ** 2));
}

function mooring(s: Scene): Berth {
  const swell = 0.25 + (0.75 * s.value.swell) / 100;
  const bow = waveAt(16, s.time - 0.31);
  const stern = waveAt(83, s.time - 0.56);
  return {
    x: swell * 1.35 * Math.sin(s.time * 0.38),
    y: -swell * 1.65 * (bow + stern) + 0.18 * s.sound,
    roll: swell * (0.064 * (bow - stern) + 0.009 * Math.sin(s.time * 1.07)),
  };
}

function afloat([x, y]: Point, p: Berth): Point {
  const c = Math.cos(p.roll),
    d = Math.sin(p.roll);
  return [
    50 + p.x + (x - 50) * c - (y - 71) * d,
    71 + p.y + (x - 50) * d + (y - 71) * c,
  ];
}

function plating(s: Scene, p: Berth, shape: Point[], ink: Pigment) {
  const c = Math.cos(p.roll),
    d = Math.sin(p.roll);
  silhouette(
    s.grid,
    shape.map((pt) => afloat(pt, p)),
    (x, y, i, j) => {
      const a = x - 50 - p.x,
        b = y - 71 - p.y;
      return ink(50 + a * c + b * d, 71 - a * d + b * c, i, j);
    },
  );
}

function cable(
  s: Scene,
  p: Berth,
  points: Point[],
  color: number,
  glyph?: string,
) {
  engrave(
    s.grid,
    points.map((pt) => afloat(pt, p)),
    color,
    glyph,
  );
}

function greySea(s: Scene) {
  const { grid, time, colors, seed } = s;
  const swell = 0.26 + (0.74 * s.value.swell) / 100;
  const wind = 0.32 + s.value.wind / 100;
  grid.each((x, y, i, j) => {
    const horizon = 72.8 + 0.64 * Math.sin(x * 0.06 - time * 0.31);
    const depth = y - horizon;
    if (depth < 0) {
      const cloud =
        Math.sin(
          y * 0.196 +
            x * 0.028 +
            0.78 * Math.sin(x * 0.064 - time * wind * 0.17),
        ) +
        0.5 * Math.sin(y * 0.43 - x * 0.086 + time * wind * 0.22) +
        0.32 * Math.sin(x * 0.13 + y * 0.14);
      const lastLight = Math.exp(-(((x - 13) / 45) ** 2));
      const bank =
        Math.exp(-((y - 63.4) ** 2) / 96) * (0.26 + 0.74 * lastLight);
      const cloudEdge = clamp(0.65 - 0.46 * cloud);
      const shore =
        70.8 -
        7.3 * clamp((x - 69) / 39) -
        1.9 * Math.sin(x * 0.083 + 1.7) -
        0.71 * Math.cos(x * 0.161);
      if (y >= shore) {
        const coast = 0.24 + 0.54 * Math.cos(x * 0.29 + y * 0.31);
        grid.cell(
          i,
          j,
          mark("..:ic", coast),
          light(colors[0], 0.27 + 0.16 * coast),
        );
      } else if (bank > 0.04 || cloud > 0.83) {
        const gleam = bank * (0.18 + 0.81 * cloudEdge);
        const mist = Math.max(0, cloud - 0.5) * (0.19 + 0.17 * lastLight);
        const grain = hash(i, j, seed);
        const tone = Math.max(gleam, mist);
        if (tone > 0.035 + grain * 0.06)
          grid.cell(
            i,
            j,
            gleam > mist ? mark(".:_=cnuO", tone) : mark(".:,-~", tone),
            light(
              mix(
                colors[1],
                colors[3],
                (gleam / Math.max(0.02, gleam + mist)) * 0.67,
              ),
              tone * 0.88,
            ),
          );
      }
      return;
    }
    const perspective = Math.log1p(depth * 0.2);
    const sea =
      Math.sin(
        perspective * 20 -
          x * (0.13 - 0.027 * Math.min(perspective, 3)) +
          time * 0.83,
      ) +
      0.71 * Math.sin(x * 0.21 + y * 0.81 - time * 1.2) +
      0.33 * Math.cos(x * 0.059 + y * 0.23 + time * 0.54);
    const fine = Math.cos(x * 0.28 + 0.62 * depth + time * 0.84);
    const crest = clamp((sea - 0.66) * 0.81);
    if (depth < 0.9) grid.cell(i, j, "-", light(colors[1], 0.53));
    else if (sea > 0.07) {
      const foam = crest * swell * clamp(depth / 8);
      const hue = mix(colors[0], colors[4], 0.14 + 0.57 * foam);
      grid.cell(
        i,
        j,
        foam > 0.47 ? "~" : mark(".,:~=-", 0.46 + 0.28 * fine + 0.22 * crest),
        light(hue, 0.27 + 0.62 * crest + 0.13 * foam),
      );
    }
  });
}

function lensAngle(s: Scene) {
  return s.time * (0.31 + s.value.beacon * 0.0038) + s.seed * 0.13;
}

export function sweepLantern(s: Scene, p: Berth) {
  const { grid, colors, time } = s;
  const [lampX, lampY] = afloat([39.2, 28.4], p);
  const lens = lensAngle(s);
  const yaw = Math.cos(lens);
  const intensity = 0.3 + (0.7 * s.value.beacon) / 100;
  const reach = 115 * Math.abs(yaw);
  if (reach > grid.dx) {
    const tip = lampX + Math.sign(yaw) * reach;
    grid.region(
      Math.min(lampX, tip),
      lampY - 22,
      Math.max(lampX, tip),
      lampY + 26,
      (x, y, i, j) => {
        const along = (x - lampX) / (tip - lampX);
        if (along < 0 || along > 1) return;
        const axis = lampY + along * (7.6 * Math.sin(lens) - 2);
        const spread = 0.93 + along * 13.6;
        const distance = Math.abs(y - axis) / spread;
        if (distance > 1) return;
        const mist = 0.75 + 0.25 * Math.sin(x * 0.16 + time * 0.62 + y * 0.37);
        const lensRib = 0.86 + 0.14 * Math.cos(distance * 13.5);
        const radiance =
          (1 - distance ** 1.7) *
          (1 - along ** 1.35) *
          mist *
          intensity *
          Math.abs(yaw) *
          lensRib;
        if (radiance < 0.048) return;
        grid.cell(
          i,
          j,
          mark(".,:;-+=xtO", Math.sqrt(radiance)),
          light(mix(colors[3], colors[4], 0.4), 0.17 + 1.07 * radiance),
        );
      },
    );
  }
  const gleam = 0.4 + 0.6 * Math.max(0, Math.sin(lens)) ** 3;
  grid.region(
    lampX - 19,
    77,
    lampX + 19,
    grid.top + grid.rows * grid.dy,
    (x, y, i, j) => {
      const d = y - 76;
      const f = Math.sin(y * 0.85 - time * 0.91 + Math.sin(x * 0.26));
      const offset = 3.8 * Math.sin(d * 0.4 + time * 0.46);
      const stripe = Math.exp(
        -(((x - lampX - offset) / (1.4 + 0.12 * d)) ** 2) - d / 27,
      );
      if (f < 0.05 || stripe < 0.062) return;
      grid.cell(
        i,
        j,
        f > 0.77 ? "=" : "-",
        light(colors[3], (0.17 + 0.67 * stripe) * gleam * intensity),
      );
    },
  );
}

const hull = contour(
  [7.2, 62.2],
  [20, 65.3, 30, 65.5, 45, 65.3],
  [64, 65.8, 81, 64.8, 89.8, 62.9],
  [89.7, 67.1, 88.2, 72.6, 83.4, 74.9],
  [72.6, 78.8, 42.6, 80.3, 26.4, 78.3],
  [19.9, 77.6, 11.1, 70.5, 7.2, 62.2],
);
const lettering = [
  ["1001", "1101", "1011", "1001", "1001"],
  ["0110", "1001", "1001", "1001", "0110"],
  ["1110", "1001", "1110", "1010", "1001"],
  ["1111", "1000", "1110", "1000", "1111"],
];

function paintName(s: Scene, p: Berth) {
  const { grid, colors } = s;
  const [cx, cy] = afloat([50.5, 70.1], p);
  const centerCol = Math.round((cx - grid.left) / grid.dx - 0.5);
  const centerRow = Math.round((cy - grid.top) / grid.dy - 0.5);
  const pigment = mix(colors[4], colors[3], 0.14);
  const slope = (Math.tan(p.roll) * grid.dx) / grid.dy;
  if (5 * grid.dy > 7.4) {
    for (let k = 0; k < 4; k++)
      grid.cell(centerCol - 2 + k, centerRow, "NORE"[k], pigment);
    return;
  }
  const unit = Math.max(1, Math.round(1.15 / grid.dx));
  const rowHeight = Math.max(1, Math.round(1.15 / grid.dy));
  for (let k = 0; k < lettering.length; k++) {
    const start = Math.round((k * 5 - 9.5) * unit);
    const top =
      centerRow + Math.round((start + 1.5 * unit) * slope - 2 * rowHeight);
    for (let j = 0; j < 5 * rowHeight; j++) {
      const line = lettering[k][Math.floor(j / rowHeight)];
      for (let i = 0; i < 4 * unit; i++) {
        if (line[Math.floor(i / unit)] === "1")
          grid.cell(
            centerCol + start + i,
            top + j,
            "#",
            light(pigment, 0.97 + 0.05 * hash(k, j, 3)),
          );
      }
    }
  }
}

export function heaveHull(s: Scene, p: Berth) {
  const { colors } = s;
  plating(s, p, hull, (x, y, i, j) => {
    const sheer = 65.5 - 0.00142 * (x - 49) ** 2;
    const plank = y - sheer;
    const fair = clamp(1 - ((x - 39) / 64) ** 2);
    const salt = hash(i, j, s.seed);
    const reflection = 0.53 + 0.32 * fair + 0.13 * Math.sin(0.085 * x - 0.4);
    const boot = y > 74.3 + 1.25 * Math.sin((x - 16) * 0.049);
    const wale = plank < 1.32;
    const strake = (plank + x * 0.013) % 2.95;
    let glyph = wale
      ? "="
      : boot
        ? "~"
        : mark("i!xarnOQ", reflection + 0.16 * salt);
    const ink = wale
      ? colors[4]
      : boot
        ? mix(colors[0], colors[1], 0.37)
        : colors[2];
    if (!wale && !boot && strake < 0.35) glyph = "-";
    return [
      glyph,
      light(ink, (wale ? 1.01 : reflection * 1.16) * (0.9 + salt * 0.12)),
    ];
  });
  for (const x of [22.5, 27.1, 68.5, 73.3, 78.1]) {
    const y = 67.4 - ((x - 49) / 52) ** 2;
    const at = afloat([x, y], p);
    s.grid.point(...at, "o", light(colors[1], 0.94));
  }
  cable(
    s,
    p,
    contour([8.7, 62.8], [28, 66.0, 68, 66.4, 89.2, 63.2]),
    light(colors[4], 0.81),
    "-",
  );
  paintName(s, p);
}

function wheelhouse(s: Scene, p: Berth) {
  const { colors } = s;
  plating(
    s,
    p,
    [
      [47, 55.8],
      [70, 55.6],
      [72, 64.8],
      [46.5, 65.2],
    ],
    (x, y) => {
      const window =
        y > 57.3 && y < 60.4 && (x - 48.3) % 4.2 < 2.3 && x > 48.3 && x < 69;
      if (window) return ["O", light(colors[3], 0.77)];
      return [
        y > 63.3 ? "=" : "|",
        light(mix(colors[1], colors[4], 0.34), 0.6 + 0.16 * Math.cos(x * 0.13)),
      ];
    },
  );
  cable(
    s,
    p,
    [
      [45.6, 55.6],
      [70.9, 55.1],
    ],
    colors[4],
    "=",
  );
  plating(
    s,
    p,
    [
      [54, 54.7],
      [54, 50.1],
      [62.2, 50.1],
      [62.6, 55.0],
    ],
    (x, y) => [
      y < 52.8 ? "=" : "|",
      (x - 54) % 3.2 > 1.1 && y < 53.7
        ? light(colors[3], 0.88)
        : light(colors[4], 0.69),
    ],
  );
  cable(
    s,
    p,
    [
      [52.5, 49.9],
      [63.8, 49.7],
    ],
    light(colors[4], 0.87),
    "-",
  );
  plating(
    s,
    p,
    [
      [66.5, 54.8],
      [65.3, 45.8],
      [68.4, 45.4],
      [70.0, 54.6],
    ],
    (_x, y) => [
      y < 47.6 ? "=" : "|",
      y < 47.6 ? colors[1] : light(colors[2], 0.9),
    ],
  );
  cable(
    s,
    p,
    [
      [65, 45.2],
      [68.9, 44.8],
    ],
    colors[0],
    "=",
  );
  cable(
    s,
    p,
    contour([60, 62.3], [59, 56.8, 59.8, 55.9, 61.8, 55.9]),
    light(colors[4], 0.73),
  );
  cable(
    s,
    p,
    contour([76.7, 63.1], [77, 56.7, 76.0, 55.4, 74.3, 55.6]),
    light(colors[4], 0.73),
  );
  for (const x of [61.7, 74.2])
    cable(
      s,
      p,
      [
        [x, 56.1],
        [x, 59.5],
      ],
      light(colors[1], 0.64),
      "|",
    );
  const dinghy = contour(
    [59.4, 59.3],
    [65, 60.4, 71.7, 59.9, 76.4, 58.7],
    [74.4, 63.7, 63.1, 66.0, 59.4, 59.3],
  );
  plating(s, p, dinghy, (_x, y) => [
    y > 61.5 ? "u" : "=",
    light(mix(colors[3], colors[4], 0.62), y > 61.5 ? 0.46 : 0.7),
  ]);
  cable(
    s,
    p,
    contour([59.4, 59.3], [65.7, 60.4, 72.3, 59.6, 76.4, 58.7]),
    light(colors[4], 0.88),
    "-",
  );
  for (const [xc, yc, radius] of [
    [29.6, 61.0, 1.65],
    [49.4, 61.4, 1.55],
  ]) {
    for (let k = 0; k < 18; k++) {
      const angle = (k * TAU) / 18;
      s.grid.point(
        ...afloat(
          [xc + radius * Math.cos(angle), yc + radius * Math.sin(angle)],
          p,
        ),
        Math.abs(Math.cos(angle)) > 0.67 ? "|" : "=",
        k % 6 < 3 ? colors[2] : colors[4],
      );
    }
  }
  for (const x of [14, 18, 22, 26, 30, 74, 78, 82, 86]) {
    const y = 64.7 - ((x - 50) / 27) ** 2;
    cable(
      s,
      p,
      [
        [x, y - 1.8],
        [x, y],
      ],
      light(colors[1], 0.91),
      "|",
    );
  }
  cable(
    s,
    p,
    [
      [13, 61.7],
      [31.9, 63.0],
    ],
    light(colors[1], 0.91),
    "-",
  );
  cable(
    s,
    p,
    [
      [72.8, 62.6],
      [87.0, 61.2],
    ],
    light(colors[1], 0.91),
    "-",
  );
}

export function laceRigging(s: Scene, p: Berth) {
  const { grid, colors, time } = s;
  const wind = s.value.wind / 100;
  const steel = mix(colors[1], colors[4], 0.36);
  for (const [ax, ay, bx, by] of [
    [11.2, 62.5, 39.2, 34.1],
    [20.7, 64, 39.2, 39.1],
    [39.2, 33.6, 73.9, 40.4],
    [73.9, 40.4, 87.2, 63.5],
    [57, 55.2, 73.9, 40.4],
  ]) {
    const sag = 1.0 + (1 - wind) * 0.72;
    cable(
      s,
      p,
      contour(
        [ax, ay],
        [
          ax + (bx - ax) / 3,
          ay + (by - ay) / 3 + sag,
          ax + (2 * (bx - ax)) / 3,
          ay + (2 * (by - ay)) / 3 + sag,
          bx,
          by,
        ],
      ),
      light(steel, 0.66),
    );
  }
  for (const [ax, ay, bx, by] of [
    [32.8, 64.8, 37.5, 34.5],
    [45.9, 64.8, 41.1, 34.5],
    [34.4, 64.7, 38.2, 34.4],
  ]) {
    cable(
      s,
      p,
      [
        [ax, ay],
        [bx, by],
      ],
      light(steel, 0.97),
    );
  }
  for (let n = 0; n < 5; n++) {
    const y = 35.8 + n * 5.7,
      next = y + 5.7;
    const spread = (v: number) => 1.93 + (v - 34.5) * 0.15;
    cable(
      s,
      p,
      [
        [39.2 - spread(y), y],
        [39.2 + spread(next), next],
      ],
      light(colors[1], 0.91),
    );
    cable(
      s,
      p,
      [
        [39.2 + spread(y), y],
        [39.2 - spread(next), next],
      ],
      light(colors[1], 0.71),
    );
  }
  cable(
    s,
    p,
    [
      [74.9, 64],
      [73.9, 37.5],
    ],
    steel,
    "|",
  );
  cable(
    s,
    p,
    [
      [69.6, 44.8],
      [78.8, 44.7],
    ],
    steel,
    "-",
  );
  const flagFlutter = (0.36 + 0.8 * wind) * Math.sin(time * 1.66);
  plating(
    s,
    p,
    [
      [73.9, 37.6],
      [80.7, 37.1 + flagFlutter],
      [78.8, 38.5 + flagFlutter],
      [81, 39.6 + flagFlutter],
      [74.1, 40.2],
    ],
    () => ["=", light(colors[2], 1.14)],
  );
  const lantern: Point[] = [
    [35.2, 26.7],
    [43.2, 26.7],
    [42.9, 32.7],
    [35.5, 32.7],
  ];
  const turn = lensAngle(s);
  plating(s, p, lantern, (x, y) => {
    const fresnel = (y - 26.9) * 1.86;
    const pane = Math.abs(x - (38.8 + 1.31 * Math.cos(turn)));
    const ray = 0.42 + 0.58 * Math.exp((-pane * pane) / 3.5);
    return [
      Math.cos(fresnel) > 0.2 ? "=" : "O",
      light(mix(colors[3], colors[4], ray * 0.72), 0.54 + ray * 0.62),
    ];
  });
  cable(
    s,
    p,
    [
      [34.4, 33.1],
      [44.0, 33.1],
    ],
    steel,
    "=",
  );
  cable(
    s,
    p,
    [
      [34.5, 34.6],
      [44.0, 34.6],
    ],
    steel,
    "-",
  );
  plating(
    s,
    p,
    [
      [34.0, 26.7],
      [36.3, 24.2],
      [39.2, 23.2],
      [42.3, 24.2],
      [44.5, 26.7],
    ],
    (_x, y) => [y > 25.6 ? "=" : "^", light(colors[2], 1.04)],
  );
  cable(
    s,
    p,
    [
      [39.2, 21.7],
      [39.2, 23.6],
    ],
    light(colors[4], 0.85),
    "|",
  );
  for (const x of [35.5, 39.2, 42.8])
    cable(
      s,
      p,
      [
        [x, 26.8],
        [x, 32.3],
      ],
      light(colors[1], 0.88),
      "|",
    );
  grid.point(...afloat([39.8, 28.9], p), "*", light(colors[4], 1.23));
}

function lanternKeeper(s: Scene, pose: Berth) {
  const { grid, colors, time } = s;
  const watch = 0.5 - 0.5 * Math.cos(time * 0.29);
  const x = 19.1 + 9.5 * watch;
  const brace = passingCrest(16, time - 0.43) * (0.25 + s.value.swell * 0.0075);
  const stride =
    Math.sin(time * 2.7) * Math.abs(Math.sin(time * 0.29)) * (1 - brace);
  const deck = 63.4 + 0.04 * (x - 20);
  const shoulder = x + 1.39 * brace;
  const crouch = brace * 1.23;
  const hand: Point = [x - 1.7 - 0.7 * brace, deck - 2.85 - 0.35 * stride];
  cable(
    s,
    pose,
    [
      [x, deck - 2.8],
      [x - 0.65 - stride * 0.7 - brace, deck],
    ],
    light(colors[1], 0.99),
  );
  cable(
    s,
    pose,
    [
      [x + 0.35, deck - 2.7],
      [x + 0.7 + stride * 0.7 + 0.7 * brace, deck],
    ],
    light(colors[0], 0.91),
  );
  plating(
    s,
    pose,
    [
      [shoulder - 0.45, deck - 6.0 + crouch],
      [shoulder + 0.87, deck - 5.9 + crouch],
      [x + 1.52, deck - 2.0],
      [x - 1.06, deck - 2.4],
    ],
    (xx) => [
      xx > x ? "H" : "i",
      light(xx > x ? colors[2] : colors[3], xx > x ? 0.78 : 0.88),
    ],
  );
  grid.point(
    ...afloat([shoulder - 0.1, deck - 6.6 + crouch], pose),
    "o",
    colors[3],
  );
  cable(
    s,
    pose,
    [[shoulder - 0.71, deck - 5.08 + crouch], hand],
    light(colors[3], 0.88),
  );
  grid.point(...afloat([hand[0], hand[1] + 0.76], pose), "@", colors[4]);
}

export function breakSwell(s: Scene, pose: Berth) {
  const { grid, colors, time } = s;
  const amplitude = 0.25 + (0.75 * s.value.swell) / 100;
  const facing = 0.2 + 0.8 * Math.max(0, Math.sin(lensAngle(s))) ** 3;
  const reflectedLamp = mix(
    colors[2],
    colors[3],
    facing * (0.25 + s.value.beacon * 0.0075),
  );
  const right = grid.left + grid.cols * grid.dx;
  const waves = Float64Array.from({ length: grid.cols }, (_, i) =>
    waveAt(grid.left + (i + 0.5) * grid.dx, time),
  );
  grid.region(grid.left, 70, right, 123, (x, y, i, j) => {
    const arriving = waves[i];
    const middle =
      77.4 - 3.8 * arriving * amplitude + 0.58 * Math.sin(x * 0.24 - time);
    const z = y - middle;
    const f = Math.sin(
      y * 0.94 -
        x * 0.18 +
        time * 1.02 +
        0.84 * Math.sin(x * 0.129 + time * 0.49),
    );
    const foam = clamp((arriving + 0.2) / 1.13) * amplitude;
    const nearHull = clamp(1 - Math.abs((x - 48) / 52) ** 3);
    if (Math.abs(z) < 0.75 + foam * 1.31 && f + foam * 1.3 > 0.36) {
      const cap = clamp(0.25 + 0.66 * foam + 0.18 * f);
      grid.cell(
        i,
        j,
        cap > 0.69 ? "~" : f > 0.18 ? "=" : "-",
        light(mix(colors[1], colors[4], cap), cap * (0.71 + 0.37 * nearHull)),
      );
    } else if (z > 2.1 && z < 38.5) {
      const brightness = Math.exp(-z / 15);
      const offset =
        Math.sin(z * 0.51 + time * 0.46) * (1.7 + z * 0.15) + pose.x;
      const h = (x - 49 - offset) / 38;
      const red = Math.max(0, 1 - h * h);
      const silver = Math.abs(x - 38 - offset) < 2.2 + z * 0.053;
      const reflected = brightness * red * (0.88 + 0.2 * arriving);
      const crest = y < 99 ? passingCrest(x - 0.9 * (y - 77), time) : 0;
      const foamLine =
        crest ** 9 * clamp((99 - y) / 6) * clamp((y - 76) / 4) * amplitude;
      if (foamLine > 0.2 && f + 0.8 * crest > 0.37) {
        grid.cell(
          i,
          j,
          f > 0.58 ? "~" : "-",
          light(mix(colors[1], colors[4], 0.66), 0.25 + 0.67 * foamLine),
        );
      } else if (reflected > 0.025 && f > 0.23 + 0.26 * (1 - red))
        grid.cell(
          i,
          j,
          f > 0.79 ? "=" : f > 0.51 ? "-" : ".",
          light(
            silver ? reflectedLamp : colors[2],
            reflected * (0.32 + 0.86 * f),
          ),
        );
    }
  });
}

function distantSquall(s: Scene) {
  const { grid, time, colors } = s;
  const width = grid.dx * grid.cols;
  const head = grid.left + width * 0.19 + 3.2 * Math.sin(time * 0.14);
  const cloud = grid.top + 17;
  const wind = 0.15 + s.value.wind * 0.003;
  grid.region(grid.left, grid.top, head + 32, 68, (x, y, i, j) => {
    const u = x - head;
    const lip =
      cloud -
      2.6 * Math.sin(u * 0.099 + 0.3 * Math.sin(time * 0.19)) +
      1.4 * Math.cos(u * 0.24 + time * 0.14);
    const drop = y - lip;
    const edge = clamp(1 - Math.abs((u + wind * drop) / 31) ** 2);
    if (edge < 0.04) return;
    const curtain =
      u + wind * drop + 1.8 * Math.sin(drop * 0.061 - time * 0.29);
    const lace = clamp(
      0.48 +
        0.29 * Math.sin(curtain * 0.23 + 1.9 * Math.sin(curtain * 0.06)) +
        0.16 * Math.cos(curtain * 0.6 - time * 0.11) +
        0.11 * Math.sin(curtain * 1.63),
    );
    if (drop > -8 && drop < 0.7) {
      const thickness = Math.max(0, 1 + Math.min(0, drop) / 8);
      const tone = edge * thickness * (0.34 + 0.38 * lace);
      if (tone > 0.1)
        grid.cell(
          i,
          j,
          drop > -1.1 && lace > 0.4 ? "~" : mark(".:inc", tone),
          light(colors[1], tone),
        );
    } else if (drop > 0.7 && lace > 0.33) {
      const rain = edge * Math.exp(-drop / 17) * lace;
      const grain = hash(i, j, s.seed);
      if (rain > 0.055 + 0.23 * grain)
        grid.cell(
          i,
          j,
          rain > 0.38 && grain < 0.28 ? "/" : rain > 0.22 ? ":" : ".",
          light(colors[1], 0.11 + 0.52 * rain),
        );
    }
  });
}

function gulls(s: Scene) {
  const { grid, colors, time } = s;
  const right = grid.left + grid.dx * grid.cols;
  for (const [inset, altitude, span, phase] of [
    [19, 15, 4.6, 0],
    [32, 20, 3.1, 1.8],
    [12, 24, 2.6, 4.7],
  ]) {
    const x = right - inset + 5.2 * Math.sin(time * 0.17 + phase);
    const y = grid.top + altitude + 2 * Math.cos(time * 0.29 + phase);
    const tip = span * (0.2 + 0.61 * Math.sin(time * 1.35 + phase));
    const wing: Point[] = [
      [x - span * 1.2, y + tip],
      [x - span * 0.58, y - 0.92],
      [x, y + 0.65],
      [x + span * 0.43, y - 0.9],
      [x + span, y + tip * 0.63],
    ];
    engrave(
      grid,
      wing,
      light(colors[4], 0.58 + 0.09 * Math.cos(time * 0.3 + phase)),
    );
    grid.point(x + 0.65, y + 0.6, "-", light(colors[1], 0.81));
  }
}

function channelBuoy(s: Scene) {
  const { grid, colors, time } = s;
  const x = Math.max(grid.left + 6.1, -1.4);
  const bottom = grid.top + grid.rows * grid.dy;
  const wave = waveAt(x - 14, time - 0.1);
  const roll = (0.1 + s.value.swell * 0.0021) * wave;
  const water =
    Math.min(bottom - 12, 93) - wave * (1.1 + s.value.swell * 0.028);
  const point = (u: number, v: number): Point => [x + u - v * roll, water + v];
  const path = (p: number[][]): Point[] => p.map(([u, v]) => point(u, v));
  const metal = mix(colors[1], colors[2], 0.66);
  const float = path([
    [-5.3, -2.3],
    [-2.7, -4.9],
    [2.4, -4.8],
    [5.3, -2.3],
    [4.2, 0.3],
    [0.8, 1.1],
    [-3.5, 0.6],
  ]);
  silhouette(grid, float, (xx, yy) => [
    yy < water - 2.3 ? "=" : "x",
    light(metal, 0.47 + 0.43 * clamp(1 - Math.abs(xx - x + 1.6) / 5)),
  ]);
  engrave(
    grid,
    path([
      [-2.6, -4.5],
      [-1.2, -13],
      [1.1, -13],
      [2.6, -4.5],
      [-1.7, -8.7],
      [1.5, -11.1],
    ]),
    light(colors[1], 0.75),
  );
  engrave(
    grid,
    path([
      [-1.4, -14],
      [0, -15.9],
      [1.4, -14],
      [-1.4, -14],
    ]),
    light(colors[2], 0.9),
  );
  const phase = (time + 1.1) % 5.3;
  const flash = Math.max(
    Math.exp(-(((phase - 0.82) / 0.21) ** 2)),
    Math.exp(-(((phase - 1.65) / 0.21) ** 2)),
  );
  grid.point(
    ...point(0, -12.8),
    "o",
    light(mix(colors[2], colors[3], 0.66), 0.64 + 0.64 * flash),
  );
  for (let row = 0; row < 8; row++) {
    const wobble = Math.sin(row * 2.05 + time * 1.09);
    const yy = water + 2.7 + 1.59 * row;
    const length = (1 - row / 9) * (2.3 + 0.94 * wobble);
    grid.stroke(
      x + wobble - length,
      yy,
      x + wobble + length,
      yy,
      "~",
      light(
        mix(metal, colors[3], 0.49 * flash),
        (0.61 + flash * 0.26) * (1 - row / 10),
      ),
    );
  }
}

export function renderSail(s: Scene) {
  const pose = mooring(s);
  greySea(s);
  distantSquall(s);
  sweepLantern(s, pose);
  gulls(s);
  laceRigging(s, pose);
  wheelhouse(s, pose);
  heaveHull(s, pose);
  lanternKeeper(s, pose);
  const bow = afloat([10.9, 66.1], pose);
  const slack = 1 - passingCrest(16, s.time - 0.31);
  engrave(
    s.grid,
    contour(bow, [
      bow[0] * 0.67 - 1.8,
      bow[1] * 0.67 + 26.7 + 3.8 * slack,
      0.33 * bow[0] - 3.6,
      bow[1] * 0.33 + 54.2 + 3.5 * slack,
      -5.4,
      80.9,
    ]),
    light(s.colors[1], 0.84),
    ":",
  );
  for (let n = 0; n < 23; n++) {
    const u = n / 22;
    const x = 17.5 + 68 * u;
    const y =
      75.2 +
      2.9 * Math.sin(Math.PI * u) +
      0.68 * Math.sin(x * 0.19 + s.time * 0.8);
    const splash = Math.cos(14 * u - s.time * 0.78) + 0.6 * Math.sin(25 * u);
    if (splash > 0.01)
      s.grid.point(
        ...afloat([x, y], pose),
        splash > 0.85 ? "~" : "-",
        light(mix(s.colors[1], s.colors[4], 0.29), 0.44 + 0.13 * splash),
      );
  }
  breakSwell(s, pose);
  channelBuoy(s);
}
