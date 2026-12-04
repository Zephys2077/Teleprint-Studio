import { clamp, hash, light, mark, mix, type Scene } from "../grid";
import { contour, type Point } from "./etching";
import { curve, ellipseMark, field, phase, smooth } from "./printBench";

function flight(s: Scene) {
  const f = field(s),
    portrait = f.width / f.height < 0.88;
  const span = Math.min(f.width * (portrait ? 0.54 : 0.4), f.height * 0.69);
  const anchor: Point = [
    f.left + f.width * (portrait ? 0.19 : 0.17),
    f.top + f.height * 0.84,
  ];
  const centre: Point = [
    f.left + f.width * (portrait ? 0.52 : 0.55),
    f.top + f.height * (portrait ? 0.32 : 0.34),
  ];
  return { f, portrait, span, anchor, centre, clock: s.time };
}
type Flight = ReturnType<typeof flight>;

function wind(time: number) {
  const t = phase(time - 8.6, 12);
  const catchWind = smooth(0, 1.08, t) * (1 - smooth(2.0, 4.5, t));
  const letOut = smooth(8.3, 10.7, t) * (1 - smooth(11.5, 12, t));
  return { catchWind, letOut };
}

function sailPose(s: Scene, f: Flight, time: number) {
  const { catchWind, letOut } = wind(time),
    slack = s.value.slack / 100;
  const x =
    f.centre[0] +
    f.span *
      (0.045 * Math.sin((time * 2 * Math.PI) / 12 - 0.8) +
        0.084 * catchWind +
        0.041 * letOut);
  const y =
    f.centre[1] +
    f.span *
      (0.018 * Math.sin((time * 4 * Math.PI) / 12) +
        0.025 * letOut -
        0.047 * catchWind);
  const angle =
    -0.18 +
    0.065 * Math.sin((time * 2 * Math.PI) / 12 + 0.3) +
    catchWind * (0.18 + 0.21 * slack);
  const ca = Math.cos(angle),
    sa = Math.sin(angle);
  return (u: number, v: number): Point => [
    x + f.span * (ca * u - sa * v),
    y + f.span * (sa * u + ca * v),
  ];
}

export function drawCourtyard(s: Scene, f: Flight) {
  const { grid, colors, seed } = s,
    { left, right, width, top, height, bottom } = f.f;
  const horizon = top + height * 0.785,
    houseWidth = clamp(height * 0.18, 15, 29);
  for (let n = -1; n <= Math.ceil(width / houseWidth) + 1; n++) {
    const x = left + n * houseWidth,
      h = hash(n, 3, seed),
      y = horizon + height * (0.015 + 0.074 * h);
    const w = houseWidth * (0.6 + 0.17 * h),
      peak = y - w * (0.53 + 0.2 * h);
    grid.polygon(
      [
        [x - w, y],
        [x, peak],
        [x + w * 0.92, y],
        [x + w * 0.92, bottom],
        [x - w, bottom],
      ],
      (xx, yy, i, j) => {
        const wall = yy > y,
          row = Math.floor((yy - peak) / 1.9);
        const tile = Math.sin((xx - x + (row % 2) * 1.2) * 0.96);
        const grain = hash(i, j, seed);
        grid.cell(
          i,
          j,
          wall ? mark("..,i", grain) : tile > 0.66 ? "/" : "=",
          light(colors[1], wall ? 0.37 + 0.14 * grain : 0.61 + 0.16 * tile),
        );
      },
    );
    const chimney = x + w * 0.48;
    grid.polygon(
      [
        [chimney - 1.1, peak + 3],
        [chimney - 1.1, peak - 0.9],
        [chimney + 1.3, peak - 0.9],
        [chimney + 1.3, peak + 6],
      ],
      (_x, _y, i, j) => grid.cell(i, j, "H", light(colors[1], 0.8)),
    );
    curve(
      s,
      [
        [x - w, y],
        [x, peak],
        [x + w * 0.92, y],
      ],
      light(colors[3], 0.55),
    );
    curve(
      s,
      [
        [x - w, y + 0.5],
        [x + w * 0.91, y + 0.5],
      ],
      light(colors[2], 0.59),
      "-",
    );
    for (const offset of [-0.46, 0.18]) {
      const xx = x + w * offset;
      grid.polygon(
        [
          [xx, y + 2.8],
          [xx + 2.8, y + 2.8],
          [xx + 2.8, y + 7],
          [xx, y + 7],
        ],
        (_, __, i, j) => grid.cell(i, j, ":", light(colors[3], 0.65)),
      );
    }
  }
  const hedge = top + height * 0.91;
  grid.region(left, hedge - 4, right, bottom, (x, y, i, j) => {
    const crown = hedge - 2.5 * Math.sin(x * 0.13) - 1.3 * Math.sin(x * 0.44);
    if (y < crown) return;
    const rough = hash(i, j, seed);
    const glint = clamp(1 - (y - crown) / 5);
    grid.cell(
      i,
      j,
      mark(".,/vx%", 0.45 * glint + 0.49 * rough),
      light(
        mix(colors[1], colors[3], 0.24 * glint),
        0.43 + 0.27 * rough + 0.21 * glint,
      ),
    );
  });
  for (let n = 0; n < Math.ceil(width / 38); n++) {
    const x = left + (width * (n + 0.25)) / Math.ceil(width / 38),
      y = top + height * (0.085 + 0.48 * hash(n, 39, seed));
    const drift = 1.75 * Math.sin((f.clock * Math.PI) / 12 + n),
      stretch = 10 + 6 * hash(n, 4, seed);
    for (let k = 0; k < 3; k++) {
      const sx = x + drift - k * 2.2,
        sy = y + k * 1.4;
      curve(
        s,
        contour(
          [sx, sy],
          [
            sx + stretch * 0.36,
            sy - 0.2,
            sx + stretch * 0.65,
            sy - 2.4,
            sx + stretch,
            sy - 1.75,
          ],
        ),
        light(k === 0 ? colors[2] : colors[1], k === 0 ? 0.49 : 0.48),
        k === 0 ? "-" : ".",
      );
    }
  }
}

export function payOutLine(s: Scene, f: Flight) {
  const { colors, grid } = s,
    { anchor, span, clock } = f;
  const knot = sailPose(s, f, clock)(0.013, -0.007);
  const { catchWind, letOut } = wind(clock);
  const sag =
    (0.078 + (0.21 * s.value.slack) / 100) * (1 - 0.84 * catchWind) +
    0.085 * letOut;
  const dx = knot[0] - anchor[0],
    dy = knot[1] - anchor[1];
  const path = contour(anchor, [
    anchor[0] + dx * 0.34,
    anchor[1] + dy * 0.28 + span * sag,
    anchor[0] + dx * 0.74,
    anchor[1] + dy * 0.69 + span * sag,
    knot[0],
    knot[1],
  ]);
  curve(s, path, light(colors[4], 0.86));
  const radius = clamp(span * 0.052, 1.65, 3.6),
    [x, y] = anchor;
  ellipseMark(s, x, y, radius * 1.25, radius, colors[3], "=");
  const theta =
    0.81 +
    letOut * 1.6 +
    catchWind * 0.34 +
    0.08 * Math.sin((clock * 2 * Math.PI) / 12);
  for (let n = 0; n < 2; n++) {
    const a = theta + n * Math.PI * 0.5;
    grid.stroke(
      x - Math.cos(a) * radius,
      y - Math.sin(a) * radius,
      x + Math.cos(a) * radius,
      y + Math.sin(a) * radius,
      "+",
      light(colors[2], 0.93),
    );
  }
  grid.stroke(
    x - 1.6 * radius,
    y + radius,
    x + 1.55 * radius,
    y - radius,
    "/",
    colors[3],
  );
}

function stitchTails(s: Scene, f: Flight) {
  const drag = s.value.drag / 100,
    { clock, span, portrait } = f;
  for (const side of [-1, 1]) {
    const path: Point[] = [];
    const tailPoint = (t: number): Point => {
      const past = clock - t * (1.08 + 2.45 * drag),
        gust = wind(past).catchWind;
      const anchor = sailPose(
        s,
        f,
        past,
      )(side < 0 ? -0.145 : 0.174, side < 0 ? 0.38 : 0.346);
      const reach = t * (side < 0 ? 0.58 : 0.73);
      const wave = Math.sin(
        (past * 2 * Math.PI) / 6 - t * 6.4 + (side < 0 ? 0.6 : 0),
      );
      return [
        anchor[0] +
          span *
            (portrait
              ? reach * (0.32 + 0.11 * gust) + 0.07 * t * wave
              : reach * (0.77 + 0.13 * gust)),
        anchor[1] +
          span *
            ((portrait ? 0.73 : 0.27) * reach +
              0.067 * t * wave +
              0.048 * Math.sin(t * 9 + 0.7 * past) * t -
              0.114 * gust * t),
      ];
    };
    for (let n = 0; n <= 44; n++) path.push(tailPoint(n / 44));
    curve(s, path, light(s.colors[side > 0 ? 2 : 3], 0.91));
    for (const t of [0.22, 0.48, 0.73, 0.95]) {
      const [x, y] = tailPoint(t),
        [xx, yy] = tailPoint(t - 0.025);
      const len = Math.hypot(x - xx, y - yy) || 1;
      const nx = -(y - yy) / len,
        ny = (x - xx) / len,
        k = span * (0.032 - 0.013 * t);
      const tint = mix(s.colors[3], s.colors[4], 0.25);
      s.grid.polygon(
        [
          [x, y],
          [x + nx * k + (x - xx) * 0.75, y + ny * k + (y - yy) * 0.75],
          [x + nx * k - (x - xx) * 0.65, y + ny * k - (y - yy) * 0.65],
        ],
        (_, __, i, j) => s.grid.cell(i, j, "x", tint),
      );
      curve(
        s,
        [
          [x - nx * k, y - ny * k],
          [x + nx * k, y + ny * k],
        ],
        tint,
        "x",
      );
    }
  }
}

export function flySwallowtail(s: Scene, f: Flight) {
  const { grid, colors } = s,
    pose = sailPose(s, f, f.clock);
  stitchTails(s, f);
  const crown = pose(0, -0.36),
    port = pose(-0.5, -0.01),
    starboard = pose(0.5, -0.08);
  const notch = pose(0.004, 0.24),
    leftTail = pose(-0.145, 0.38),
    rightTail = pose(0.174, 0.346),
    hub = pose(0.009, -0.043);
  const panels = [
    { points: [crown, starboard, hub], color: mix(colors[3], colors[4], 0.55) },
    { points: [crown, hub, port], color: colors[3] },
    {
      points: [port, hub, notch, leftTail],
      color: mix(colors[2], colors[3], 0.18),
    },
    { points: [hub, starboard, rightTail, notch], color: colors[2] },
  ];
  for (const { points, color } of panels) {
    grid.polygon(points, (x, y, i, j) => {
      const rib = Math.sin(
        (28 * ((x - hub[0]) * 0.65 + (y - hub[1]))) / f.span,
      );
      const weave = (i + j) % 3;
      grid.cell(
        i,
        j,
        mark("=xoX%#", 0.49 + 0.22 * rib + 0.08 * weave),
        light(color, 0.82 + 0.12 * rib + 0.03 * weave),
      );
    });
  }
  curve(
    s,
    [crown, starboard, rightTail, notch, leftTail, port, crown],
    colors[4],
  );
  curve(
    s,
    contour(port, [
      ...pose(-0.24, -0.006),
      ...pose(0.31, -0.135),
      ...starboard,
    ]),
    colors[4],
  );
  curve(s, [crown, hub, notch], colors[3]);
  curve(s, [hub, rightTail], light(colors[4], 0.83));
  for (const side of [-1, 1]) {
    const u = side * 0.245,
      v = side < 0 ? -0.085 : -0.119;
    const eye = contour(
      pose(u - 0.055, v),
      [
        ...pose(u - 0.027, v - 0.043),
        ...pose(u + 0.035, v - 0.038),
        ...pose(u + 0.055, v),
      ],
      [
        ...pose(u + 0.024, v + 0.036),
        ...pose(u - 0.035, v + 0.037),
        ...pose(u - 0.055, v),
      ],
    );
    grid.polygon(eye, (_, __, i, j) => grid.cell(i, j, "x", colors[1]));
    curve(s, eye, light(colors[3], 0.82));
    const [x, y] = pose(u + 0.003, v);
    grid.point(x, y, "o", colors[4]);
    curve(
      s,
      contour(pose(side * 0.38, 0.018), [
        ...pose(side * 0.31, 0.087),
        ...pose(side * 0.22, 0.15),
        ...pose(side * 0.16, 0.257),
      ]),
      colors[3],
    );
  }
}

export function renderSilkKite(s: Scene) {
  const sky = flight(s);
  drawCourtyard(s, sky);
  payOutLine(s, sky);
  flySwallowtail(s, sky);
}
