import { clamp, hash, light, mark, mix, TAU, type Scene } from "../grid";
import { contour, engrave, silhouette, type Point } from "./etching";
import { actorSpace } from "./gesture";

const waterline = 85;

function ease(from: number, to: number, value: number) {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

function hunt(s: Scene, time = s.time) {
  const clock = (time + 0.75 * hash(2, 8, s.seed)) % 12.8;
  const poise = s.value.poise / 100;
  const listen = ease(3.9, 6.1, clock) * (1 - ease(6.2, 6.55, clock));
  const strike = ease(6.25, 6.92, clock) * (1 - ease(7.0, 9.45, clock));
  const angle =
    0.04 +
    poise * (0.08 * Math.sin(time * 0.66) - 0.24 * listen) +
    Math.min(1, poise * 2.5) * 1.55 * strike;
  return { angle, clock, listen };
}

export function heronWeight(s: Scene, time = s.time) {
  const { clock } = hunt(s, time);
  const forward = ease(8.75, 9.95, clock);
  const recover = ease(1.3, 2.55, clock);
  const lift = Math.sin(Math.PI * forward) + Math.sin(Math.PI * recover);
  const transfer = ease(9.9, 11.05, clock) - ease(2.5, 3.8, clock);
  return {
    x: 1.7 + 3.4 * transfer,
    y: 0.8 * transfer - 0.95 * lift,
    foot: 7.4 * (forward - recover),
    lift: 6.6 * lift,
  };
}
const body = contour(
  [19, 68],
  [28, 62, 28, 50, 43, 46],
  [48, 44, 54, 45, 58, 51],
  [63, 58, 55, 63, 48, 64],
  [38, 65, 28, 64, 19, 68],
);
const wing = contour(
  [19, 68],
  [26, 62, 31, 50, 43, 47],
  [48, 46, 52, 47, 55, 51],
  [54, 56, 48, 59, 42, 60],
  [36, 63, 26, 67, 19, 68],
);

export function bendReeds(s: Scene) {
  const { grid, colors, time, seed } = s;
  const breeze = s.value.breeze / 100;
  const right = grid.left + grid.cols * grid.dx;
  const bottom = grid.top + grid.rows * grid.dy;
  for (
    let bed = Math.floor(grid.left / 12);
    bed < Math.ceil(right / 12);
    bed++
  ) {
    const anchor = bed * 12 + hash(bed, 1, seed) * 6;
    const distance = clamp((Math.abs(anchor - 51) - 18) / 32);
    const bank = 75 + 3 * Math.sin(bed * 0.88) + 9 * hash(bed, 2, seed);
    for (let n = 0; n < 5; n++) {
      const root = anchor + (hash(bed, n + 7, seed) - 0.5) * 17;
      const height =
        (9 + 37 * distance) * (0.32 + 0.68 * hash(bed, n + 18, seed));
      const lean =
        (hash(bed, n + 29, seed) - 0.4) * 10 +
        breeze * height * 0.13 * Math.sin(time * 0.64 + root * 0.06);
      const stemInk = light(
        mix(colors[3], colors[2], 0.46),
        0.22 + 0.3 * distance,
      );
      const tip: Point = [root + lean, bank - height];
      engrave(
        grid,
        contour(
          [root, bank],
          [
            root - 1,
            bank - height * 0.35,
            root + lean * 0.35,
            bank - height * 0.7,
            ...tip,
          ],
        ),
        stemInk,
      );
      if (height < 12) continue;
      for (let k = 0; k < 6; k++) {
        const t = k / 6;
        const sprig = 0.8 + 2.1 * Math.sin(Math.PI * t);
        const x = tip[0] + t * lean * 0.11,
          y = tip[1] - t * 5;
        grid.point(
          x - sprig,
          y + 1.1,
          "/",
          light(colors[2], 0.34 + 0.15 * distance),
        );
        grid.point(x, y, "i", stemInk);
        grid.point(x + sprig, y + 0.7, "'", light(colors[2], 0.49));
      }
      const side = n % 2 ? 1 : -1;
      engrave(
        grid,
        contour(
          [root + lean * 0.17, bank - height * 0.4],
          [
            root + side * 2,
            bank - height * 0.65,
            root + side * 7,
            bank - height * 0.88,
            root + side * 7.7,
            bank - height * 0.81,
          ],
        ),
        stemInk,
      );
    }
  }
  const diskX = 25,
    diskY = 29,
    radius = 10.9;
  grid.region(
    diskX - radius,
    diskY - radius,
    diskX + radius,
    diskY + radius,
    (x, y, i, j) => {
      const r = Math.hypot(x - diskX, y - diskY) / radius;
      if (r > 1) return;
      const mist = Math.sin(y * 0.64 + 0.65 * Math.sin(x * 0.07 - time * 0.12));
      if (mist > 0.89 && y > diskY) return;
      grid.cell(
        i,
        j,
        mark(".:;-=cO", 0.64 - 0.18 * r - 0.2 * mist),
        light(
          mix(colors[2], colors[4], 0.54),
          0.6 + 0.24 * (1 - r) - 0.11 * mist,
        ),
      );
    },
  );
  const depth = 0.25 + (0.75 * s.value.water) / 100;
  grid.region(grid.left, waterline - 7, right, bottom, (x, y, i, j) => {
    const ripple = Math.sin(
      y * 1.1 + Math.sin(x * 0.09 - time * 0.43) + 0.12 * x - time * 0.71,
    );
    const opening = Math.cos(x * 0.19 + Math.sin(y * 0.28) + time * 0.31);
    if (ripple < 0.66 || opening < 0.08) return;
    const reedLight = Math.exp(-Math.abs(x - diskX - 1.8 * Math.sin(y)) / 8);
    grid.cell(
      i,
      j,
      opening > 0.74 ? "~" : "-",
      light(
        mix(colors[3], colors[2], reedLight * 0.8),
        depth * (0.17 + 0.38 * opening + 0.2 * reedLight),
      ),
    );
  });
}

export function wadeShallows(s: Scene) {
  const brass = mix(s.colors[2], s.colors[4], 0.23);
  const weight = heronWeight(s);
  for (const [hip, knee, foot, shade] of [
    [48, 51, 53, 0.74],
    [43.8, 43, 40.8, 1.12],
  ]) {
    const ankley = 74.4,
      lean = (0.35 * Math.sin(s.time * 0.39) * s.value.poise) / 100;
    const far = hip === 48;
    const footX = foot + (far ? weight.foot : 0);
    const footY = waterline - (far ? weight.lift : 0);
    const upper: Point = [hip + weight.x, 61.5 + weight.y],
      hock: Point = [
        knee +
          lean +
          (far ? weight.foot * 0.5 + weight.lift * 0.46 : weight.x * 0.4),
        ankley - (far ? weight.lift * 0.55 : 0),
      ],
      toe: Point = [footX, footY];
    engrave(s.grid, [upper, hock, toe], light(brass, shade));
    engrave(
      s.grid,
      [
        [upper[0] - 0.66, upper[1] + 1.5],
        [hock[0] - 0.4, hock[1] - 2.2],
      ],
      light(mix(s.colors[1], brass, 0.58), shade * 0.69),
      "i",
    );
    s.grid.point(...hock, "o", light(s.colors[2], shade * 0.92));
    const curl = far ? weight.lift * 0.24 : 0;
    const tibia = light(brass, shade * 0.69);
    const forwardToes: Point[] = [
      [4.0, -1.1],
      [6.2, 0.35],
      [4.0, 1.8],
    ];
    for (const [length, spread] of forwardToes) {
      const knuckle: Point = [
        footX + length * 0.53,
        footY + spread * 0.48 - 0.18,
      ];
      engrave(
        s.grid,
        [toe, knuckle, [footX + length - 0.37 * curl, footY + spread + curl]],
        tibia,
      );
    }
    engrave(
      s.grid,
      [
        toe,
        [footX - 1.1, footY - 0.32],
        [footX - 2.7, footY + 0.42 + curl * 0.4],
      ],
      tibia,
    );
    if (!far || weight.lift < 1.5) {
      const submerged = light(mix(s.colors[3], brass, 0.29), shade * 0.46);
      s.grid.stroke(
        footX - 2.7,
        footY + 1.6,
        footX - 0.9,
        footY + 1.8,
        "~",
        submerged,
      );
      s.grid.stroke(
        footX + 3.1,
        footY + 2.1,
        footX + 5.5,
        footY + 2.0,
        "-",
        submerged,
      );
    }
  }
}

export function mantleFeathers(s: Scene) {
  const { grid, colors, time, seed } = s;
  const feather = mix(colors[1], colors[4], 0.39);
  silhouette(grid, body, (x, y, i, j) => {
    const value = clamp(0.75 - 0.028 * (y - 52) + hash(i, j, seed) * 0.14);
    return [
      mark(".,:i!tnoaO", value),
      light(mix(colors[1], colors[4], value * 0.68), value + 0.18),
    ];
  });
  silhouette(grid, wing, (x, y) => {
    const ridge = (x * 0.36 + y * 0.66 + 1.4 * Math.sin(x * 0.105)) % 2.8;
    const shoulder = Math.exp(-((x - 48) ** 2 / 90 + (y - 50) ** 2 / 45));
    const shine = 0.49 + shoulder * 0.36 + 0.15 * Math.cos(ridge * 2.2);
    return [
      ridge < 0.66 ? "/" : mark(":;itnaw", shine),
      light(mix(colors[0], feather, 0.32 + 0.58 * shoulder), shine + 0.08),
    ];
  });
  for (let n = 0; n < 7; n++) {
    const wind =
      (0.68 * Math.sin(time * 0.53 + n * 0.72) * s.value.breeze) / 100;
    const start: Point = [53.3 - n * 0.84, 53.3 - n * 0.63];
    const end: Point = [17.4 + n * 1.71, 69 - n * 1.23 + wind];
    const midX = (start[0] + end[0]) / 2,
      midY = (start[1] + end[1]) / 2;
    const primary = contour(
      start,
      [midX + 3, midY - 1.7, midX - 3.4, midY + 0.2, ...end],
      [midX - 3.5, midY + 2.3, midX + 4.8, midY + 2.0, ...start],
    );
    silhouette(grid, primary, (x, y) => {
      const rachis = Math.sin(x * 0.49 + y * 1.14 + n * 0.34);
      return [
        rachis > 0.65 ? "/" : "v",
        light(
          mix(colors[0], colors[1], 0.47 + 0.36 * (n / 6)),
          0.85 + 0.17 * rachis,
        ),
      ];
    });
    engrave(
      grid,
      contour(start, [midX + 4, midY - 0.4, midX - 3, midY + 1.0, ...end]),
      light(mix(colors[1], colors[4], 0.34), 0.76 + (n % 3) * 0.09),
    );
  }
  for (let row = 2; row >= 0; row--) {
    for (let n = 0; n < 5 - row; n++) {
      const x = 38.8 + n * 2.58 - row * 2.25,
        y = 49.7 - 0.58 * Math.sin(n * 0.93) + row * 2.0;
      const length = 4.4 + row * 1.38;
      const covert = contour(
        [x + 2, y],
        [
          x + 0.8,
          y + length * 0.5,
          x - length * 0.62,
          y + length,
          x - length,
          y + length * 0.88,
        ],
        [x - length * 0.37, y + 1.5, x - 1.5, y - 0.3, x + 2, y],
      );
      silhouette(grid, covert, (xx, yy) => [
        xx + yy > x + y + 0.6 ? "u" : "/",
        light(
          mix(colors[1], feather, 0.29 + n / 12),
          0.77 + 0.14 * Math.cos(n + row),
        ),
      ]);
    }
  }
}

function headPose(s: Scene, time = s.time) {
  const dip =
    (0.7 * Math.sin(time * 0.47) + 0.4 * Math.sin(time * 0.72)) *
      (0.35 + s.value.poise / 100) +
    0.24 * s.sound;
  const reach = (0.88 * Math.sin(time * 0.34) * s.value.poise) / 100;
  const headX = 61.5 + reach,
    headY = 24 + dip;
  const { angle, listen } = hunt(s, time);
  const yaw = Math.cos(angle),
    pitch = Math.sin(angle);
  const tilt = ([x, y]: Point): Point => [
    52 + (x - 52) * yaw - (y - 50) * pitch,
    50 + (x - 52) * pitch + (y - 50) * yaw,
  ];
  const at = (x: number, y: number): Point => tilt([headX + x, headY + y]);
  return { reach, dip, angle, listen, yaw, pitch, at };
}

function watchWater(s: Scene) {
  const { grid, colors, time } = s;
  const { reach, dip, angle, listen, yaw, pitch, at } = headPose(s);
  const extension = clamp(angle / 1.58);
  const headJoin = at(-3.3, 0.9);
  const between = (upright: Point, extended: Point): [number, number] => [
    upright[0] + extension * (extended[0] - upright[0]),
    upright[1] + extension * (extended[1] - upright[1]),
  ];
  const elbow = between([60.7, 39.1], [66.6, 48.8]);
  const spine = contour(
    [52.1, 53.3],
    [
      ...between([53.0, 47.0], [55.7, 51.1]),
      ...between([61.0, 44.8], [61.7, 47.4]),
      ...elbow,
    ],
    [
      ...between([60.4, 33.6], [70.2, 48.9]),
      ...between(
        [50.2 + reach, 32.4 + dip],
        [headJoin[0] - 1, headJoin[1] - 9],
      ),
      ...between(
        [54.2 + reach, 27.2 + dip],
        [headJoin[0] - 2.2, headJoin[1] - 5.2],
      ),
    ],
    [
      ...between(
        [55.2 + reach, 25.6 + dip],
        [headJoin[0] - 1.6, headJoin[1] - 3.8],
      ),
      headJoin[0] - 1.2 * yaw,
      headJoin[1] - 1.2 * pitch,
      ...headJoin,
    ],
  );
  const near: Point[] = [],
    far: Point[] = [];
  for (let i = 0; i < spine.length; i++) {
    const prev = spine[Math.max(0, i - 1)],
      next = spine[Math.min(spine.length - 1, i + 1)];
    const vx = next[0] - prev[0],
      vy = next[1] - prev[1],
      len = Math.hypot(vx, vy) || 1;
    const t = i / (spine.length - 1);
    const width = 4.25 - 2.86 * Math.sin((t * Math.PI) / 2);
    const x = spine[i][0],
      y = spine[i][1];
    near.push([x - (width * vy) / len, y + (width * vx) / len]);
    far.push([x + (width * vy) / len, y - (width * vx) / len]);
  }
  silhouette(grid, [...near, ...far.slice().reverse()], (x, y, i, j) => {
    const chin = Math.sin(x * 0.72 - y * 0.31 + Math.sin(y * 0.21));
    const dark = chin > 0.75;
    return [
      dark ? "v" : mark("itfvocOQ", 0.55 + 0.27 * chin),
      light(dark ? colors[1] : colors[4], 0.85 + hash(i, j, s.seed) * 0.12),
    ];
  });
  engrave(grid, near.slice(1), light(colors[4], 1.06));
  for (let i = 0; i < 3; i++) {
    const start = near[2 + i] ?? near[1];
    const end: Point = [
      51.4 + i * 1.2,
      59.4 - i * 0.9 + 0.4 * Math.sin(time * 0.63 + i),
    ];
    engrave(
      grid,
      contour(start, [
        start[0] - 0.6,
        start[1] + 2.7,
        end[0] + 1,
        end[1] - 2,
        ...end,
      ]),
      light(colors[1], 0.92),
    );
  }
  const crown = contour(
    at(-7.2, 2.0),
    [...at(-6.2, -2.8), ...at(-2.7, -4.15), ...at(1, -3.3)],
    [...at(3.4, -2.6), ...at(5.2, -1.0), ...at(6.3, 0.1)],
    [...at(2.4, 2.75), ...at(-2.4, 3.2), ...at(-7.2, 2.0)],
  );
  const head = at(0, 0);
  silhouette(grid, crown, (x, y) => {
    const cheek = (y - head[1]) * yaw - (x - head[0]) * pitch;
    return [
      cheek < -0.6 ? "O" : "u",
      cheek < -0.6 ? colors[4] : light(colors[1], 1.12),
    ];
  });
  engrave(
    grid,
    [at(-6.3, -0.2), at(-1, -0.8), at(2.6, -0.4)],
    light(colors[0], 0.69),
    "=",
  );
  const plume = Math.sin(time * 0.64) * s.value.breeze * 0.016;
  for (let k = 0; k < 2; k++)
    engrave(
      grid,
      contour(at(-4.4, -0.8), [
        ...at(-7, -1.7),
        ...at(-11, -0.8 + plume),
        ...at(-15 + k * 2.1, 1.5 + k + plume + 1.6 * listen),
      ]),
      light(colors[1], k ? 0.87 : 0.67),
    );
  silhouette(grid, [at(3.2, -0.84), at(24.7, 1.55), at(5.2, 2.75)], () => [
    "=",
    colors[2],
  ]);
  engrave(
    grid,
    [at(4.7, -0.6), at(25, 1.6)],
    light(mix(colors[2], colors[4], 0.34), 1.19),
    "-",
  );
  grid.point(...at(1.45, -0.33), "@", light(colors[2], 1.32));
  grid.point(...at(2.35, -0.64), ".", colors[4]);
}

function mirrorMarsh(s: Scene) {
  const { grid, colors } = s;
  const depth = 0.34 + (s.value.water / 100) * 0.66;
  grid.region(8, waterline + 1, 92, waterline + 28, (x, y, i, j) => {
    const d = y - waterline;
    const band = Math.sin(
      d * 1.83 + Math.sin(x * 0.14 - s.time * 0.78) + s.time * 0.69,
    );
    if (band < 0.02) return;
    const x0 =
      x + Math.sin(d * 0.89 - s.time * 0.59) * (0.38 + 0.06 * d) * depth;
    const col = Math.floor((x0 - grid.left) / grid.dx);
    const row = Math.floor((waterline - d / 0.44 - grid.top) / grid.dy);
    if (col < 0 || col >= grid.cols || row < 0) return;
    const n = (row * grid.cols + col) * 4;
    if (grid.data[n + 3] <= 32) return;
    const ink =
      (grid.data[n] << 16) | (grid.data[n + 1] << 8) | grid.data[n + 2];
    grid.cell(
      i,
      j,
      band > 0.68 ? "=" : "-",
      light(mix(ink, colors[3], 0.2), (0.62 - 0.008 * d) * depth),
    );
  });
}

function disturbWater(s: Scene) {
  const { clock } = hunt(s);
  const contact = clock - 6.91;
  const hitTime = s.time - contact;
  const [tipX, tipY] = headPose(s, hitTime).at(25, 1.6);
  const hitOffset = heronWeight(s, hitTime);
  const strikeX = tipX + hitOffset.x,
    strikeY = tipY + hitOffset.y;
  const strength = Math.min(1, s.value.poise / 40);
  const { grid, colors } = s;
  const footAge = clock - 9.95;
  if (footAge > 0 && footAge < 2.3) {
    const radius = 1.3 + footAge * 5.1;
    const ink = light(
      mix(colors[3], colors[4], 0.43),
      (1 - footAge / 2.3) * (0.42 + (0.53 * s.value.water) / 100),
    );
    for (let j = 0; j < 48; j++) {
      const a = (j / 48) * TAU;
      if (Math.sin(3 * a) > 0.85) continue;
      grid.point(
        53 + radius * Math.cos(a),
        waterline + radius * 0.22 * Math.sin(a),
        "-",
        ink,
      );
    }
  }
  for (let i = 0; i < 3; i++) {
    const age = contact - i * 0.38;
    if (strikeY < waterline - 2.4 || age <= 0 || age >= 3.1) continue;
    const radius = 1 + age * 6.3;
    const ink = light(
      mix(colors[3], colors[4], 0.54),
      (1 - age / 3.1) * (0.6 + strength * 0.48),
    );
    for (let j = 1; j <= 42; j++) {
      const arc = (j / 42) * TAU;
      if (Math.cos(arc * 3 + age * 0.7) > 0.77) continue;
      grid.point(
        strikeX + Math.cos(arc) * radius,
        waterline + Math.sin(arc) * radius * 0.19,
        "-",
        ink,
      );
    }
  }
  const flight = ease(6.56, 7.65, clock);
  const retreat = 1 - ease(8.3, 12.2, clock);
  const fishX = 77 + 33 * flight * retreat + 1.9 * Math.sin(s.time * 0.55);
  const arch = Math.sin(Math.PI * flight) * strength;
  const fishY = waterline + 3.2 - 8 * arch;
  const weight = 0.55 + arch * 0.45;
  const heading = 1 - 2 * ease(7.55, 8.3, clock) + 2 * ease(12.1, 12.9, clock);
  engrave(
    grid,
    [
      [fishX - 4.5 * heading, fishY + 0.9],
      [fishX - 1.9 * heading, fishY + 0.45],
      [fishX, fishY - 0.65],
      [fishX + 2.35 * heading, fishY],
    ],
    light(colors[3], weight),
  );
  grid.point(fishX, fishY, "o", light(colors[4], weight));
  grid.point(
    fishX - 3.5 * heading,
    fishY - 0.6,
    Math.abs(heading) < 0.25 ? ":" : heading > 0 ? ">" : "<",
    light(colors[2], weight),
  );
}

function farEstuary(s: Scene) {
  const { grid, colors, time } = s;
  const width = grid.cols * grid.dx,
    height = grid.rows * grid.dy;
  const right = grid.left + width;
  const mist = mix(colors[3], colors[1], 0.62);
  const mud = mix(colors[0], colors[2], 0.25);
  for (let x = grid.left; x < right; x += grid.dx) {
    const dune = 65 + 2.4 * Math.sin(x * 0.087) + 1.7 * Math.cos(x * 0.15);
    const near = dune + 4 + 3.6 * Math.cos(x * 0.063);
    grid.point(x, dune, "-", light(mist, 0.44));
    if (Math.cos(x * 0.24) > -0.32) {
      grid.point(x, dune + 1.4, ".", light(mist, 0.3));
      grid.point(x, near, "~", light(mist, 0.47));
    }
    const bars = grid.top + height - 5 - 5 * Math.sin(x * 0.037 + 0.29);
    for (let n = 0; n < 4; n++) {
      const edge = bars - n * 2.1 + n * Math.sin(x * 0.06) * 0.52;
      if (Math.cos(x * (0.09 + n * 0.012) + n) > -0.54)
        grid.point(
          x,
          edge,
          n ? "-" : "~",
          light(mix(mud, mist, 0.54), 0.56 - n * 0.07),
        );
    }
  }
  const track = ((time * 1.49 + width * 0.61) % (width + 36)) - 29;
  for (const [index, [dx, dy, spread]] of [
    [0, 0, 2.1],
    [5.3, -1.9, 2.6],
    [10.1, -4.6, 2.8],
    [16, -3.3, 2.3],
    [21.1, -1.7, 2],
  ].entries()) {
    const x = grid.left + track + dx;
    const y =
      grid.top + 0.2 * height + dy + 0.45 * Math.cos(time * 0.69 + index);
    const rise = 0.45 + 1.27 * Math.sin(time * 3 + index * 0.82);
    const bird = light(mix(colors[1], colors[2], 0.41), 0.74 - index * 0.03);
    engrave(
      grid,
      [
        [x - spread, y - rise],
        [x - 0.8, y - 0.6 * rise],
        [x, y],
        [x + 0.7, y - rise * 0.7],
        [x + spread, y - rise * 0.88],
      ],
      bird,
    );
  }
}

function willowBough(s: Scene) {
  const { grid, colors, time } = s;
  const width = grid.cols * grid.dx;
  const right = grid.left + width;
  const top = grid.top;
  const span = Math.min(48, width * 0.37),
    tip = right - span;
  const drift = s.value.breeze / 100;
  const twig = mix(colors[0], colors[2], 0.47);
  const sorrel = mix(colors[3], colors[2], 0.41);
  const arm = contour(
    [right + 4, top - 1],
    [
      right - span * 0.2,
      top + 0.5,
      right - span * 0.38,
      top + 5.2,
      right - span * 0.51,
      top + 5.4,
    ],
    [right - span * 0.74, top + 5.5, tip + 3, top + 8.1, tip, top + 6.2],
  );
  engrave(grid, arm, light(twig, 0.76));
  engrave(
    grid,
    arm.slice(0, Math.floor(arm.length * 0.52)).map(([x, y]) => [x, y - 1.1]),
    light(twig, 0.51),
  );
  for (let b = 1; b <= 7; b++) {
    const index = Math.floor((b * (arm.length - 1)) / 8);
    const [startX, startY] = arm[index];
    const length = 3 + (1 - b / 8) ** 1.35 * (20 + 7 * Math.sin(b * 1.28) ** 2);
    const sway =
      drift *
      (2.1 * Math.sin(time * 0.6 + startX * 0.09) +
        0.85 * Math.sin(1.1 * time + b));
    const vine = contour(
      [startX, startY],
      [
        startX - 1,
        startY + 5,
        startX - 4.1,
        startY + length * 0.57,
        startX - 2.6 + sway,
        startY + length,
      ],
    );
    engrave(grid, vine, light(twig, 0.53 + 0.035 * b));
    for (let k = 2; k < vine.length; k += 2) {
      const [x, y] = vine[k];
      const side = (k / 2 + b) % 2 ? -1 : 1;
      const t = k / vine.length;
      const reach = 1.7 + 2.5 * Math.sin(t * Math.PI);
      const end: Point = [
        x + side * reach + sway * t * 0.35,
        y + 3.5 + 1.7 * t,
      ];
      const mid: Point = [x + side * (reach * 0.64 + 0.6), y + 1.7];
      const pigment = light(sorrel, 0.58 + 0.17 * Math.sin(k + b) ** 2);
      engrave(grid, [[x, y], mid, end], pigment);
      grid.point(mid[0], mid[1], side > 0 ? "\\" : "/", pigment);
    }
  }
}

function fallenRush(s: Scene) {
  const { grid, colors, time } = s;
  const width = grid.cols * grid.dx,
    height = grid.rows * grid.dy;
  const water = s.value.water / 100;
  const x = grid.left + width * 0.28 + Math.sin(time * 0.16) * 2.9 * water;
  const y = grid.top + height - 11 + 0.67 * Math.sin(time * 0.89) * water;
  const pitch = -0.18 + 0.053 * water * Math.sin(time * 0.54);
  const point = (u: number, v: number): Point => [x + u, y + u * pitch + v];
  const husk = mix(colors[2], colors[1], 0.37);
  engrave(
    grid,
    contour(point(-10, 1.8), [
      ...point(-6.5, 2),
      ...point(1, -1.1),
      ...point(4, -0.9),
    ]),
    light(husk, 0.65),
  );
  for (let k = 0; k < 7; k++) {
    const u = 2.6 + k * 0.86;
    const hull = 1.4 * Math.sin((Math.PI * (k + 1)) / 8);
    grid.point(...point(u, -0.9), k % 2 ? "x" : "c", light(husk, 0.84));
    grid.point(...point(u, -0.9 - hull), "'", light(husk, 0.64));
  }
  const glint = 0.55 + 0.22 * Math.sin(time * 0.79);
  engrave(
    grid,
    contour(point(-9, 3), [
      ...point(-4, 2.9),
      ...point(4, 2.6),
      ...point(10, 0),
    ]),
    light(colors[3], glint * 0.78),
    "-",
  );
}

export function renderHeron(s: Scene) {
  farEstuary(s);
  willowBough(s);
  bendReeds(s);
  wadeShallows(s);
  const weight = heronWeight(s);
  const bird = actorSpace(s, weight.x, weight.y);
  mantleFeathers(bird);
  watchWater(bird);
  mirrorMarsh(s);
  disturbWater(s);
  fallenRush(s);
}
