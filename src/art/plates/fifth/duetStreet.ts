import type { Ink } from "./ink";
import { blend, ease, type PaintingOptions, type Point } from "./palette";

type Portrait = "illustrator" | "sitter" | "traveller" | "walker" | "sailor" | "caller";

const profiles = {
  illustrator: { bun: true, nose: 41, chin: 18, jaw: 9, brow: 0, lip: 1 },
  sitter:      { bun: false, nose: 47, chin: 27, jaw: -6, brow: 3, lip: 0 },
  traveller:   { bun: true, nose: 42, chin: 23, jaw: 6, brow: 1, lip: 3 },
  walker:      { bun: false, nose: 45, chin: 30, jaw: -7, brow: 2, lip: 1 },
  sailor:      { bun: false, nose: 48, chin: 24, jaw: -9, brow: 4, lip: -1 },
  caller:      { bun: true, nose: 39, chin: 19, jaw: 5, brow: 0, lip: 0 },
} as const;

function profile(
  p: Ink,
  skin: string,
  fall: string,
  hair: string,
  person: Portrait,
  gaze = 0,
) {
  const { bun, nose, chin, jaw, brow, lip } = profiles[person];
  p.path(
    `M -30 -44 Q -48 -57 -46 -93 Q -43 -135 -9 -141 Q 26 -147 38 -120 L 38 -95 Q 37 -88 33 -81 Q 34 -75 ${nose - 3} -62 Q ${nose + 3} -56 ${nose - 2} -54 L 35 -51 Q 32 -49 36 -46 L ${37 + lip} -44 L 34 -41 Q 36 -38 33 -36 Q 34 -25 ${chin} -21 Q 10 ${-16 + jaw * .28} 6 -19 L 5 -7 L 23 8 L 7 25 L -34 15 L -47 0 L -28 -14 Z`,
    skin,
  );
  p.path(`M -26 -60 Q -18 -39 -3 -34 Q 12 -24 ${chin} -25 Q 12 -16 4 -18 L 4 -5 Q -7 1 -23 -4 L -38 -7 L -28 -15 Z`, fall);
  p.path(`M -25 -57 Q -19 -38 -4 -35 Q 11 -26 ${chin} -25 Q 14 -20 7 -22 Q -14 -27 -25 -38 Z`, blend(skin,fall,.35));
  if (bun) {
    p.path(
      "M -34 -47 Q -61 -39 -63 -64 Q -73 -56 -76 -72 Q -78 -95 -58 -103 Q -50 -109 -43 -108 Q -37 -138 -11 -144 Q 24 -152 39 -122 Q 38 -109 31 -106 Q 29 -119 21 -119 Q 12 -99 -6 -89 Q -15 -74 -32 -76 Z",
      hair,
    );
  } else {
    p.path(
      "M -34 -46 Q -59 -57 -57 -99 Q -55 -134 -26 -143 Q -3 -156 19 -142 Q 33 -146 42 -126 L 39 -114 Q 28 -112 17 -120 Q 2 -122 -14 -110 L -15 -88 L -24 -76 L -27 -55 Z",
      hair,
    );
  }
  p.path("M -25 -79 Q -36 -91 -38 -76 Q -35 -61 -26 -60", skin);
  p.path("M -31 -77 Q -34 -82 -32 -72", undefined, fall, 3);
  p.path(`M 11 -85 Q 21 ${-95 + brow} 33 -87 Q 26 ${-90 + brow} 12 ${-82 + .4 * brow} Z`,hair);
  p.path("M 15 -77 Q 23 -84 32 -77 Q 26 -70 18 -74 Z",blend(skin,"#fff0d8",.70));
  p.oval(26 + 1.8 * gaze,-77 + .85 * gaze,3.2,3.4,hair);
  p.path("M 15 -77 Q 23 -84 32 -77",undefined,hair,2.5);
  p.path(`M ${nose - 11} -55 Q ${nose - 7} -57 ${nose - 5} -55`, undefined, fall, 2.3);
  p.path(`M 25 ${-45 - lip} Q 32 -42 36 -45`, undefined, blend(fall,"#663c4a",.42), 2.4);
  p.path("M -42 -105 Q -36 -127 -14 -134 Q 6 -140 18 -132", undefined, blend(hair,fall,.53), 3.4);
  if (person === "sailor") {
    p.path("M -26 -52 Q -17 -40 -7 -36 Q 8 -28 22 -27 Q 13 -21 3 -24 Q -15 -29 -24 -39 Z", blend(skin,hair,.25));
    p.path("M 10 -69 Q 17 -64 23 -65",undefined,fall,2.1);
  }
  p.path("M -29 -8 Q -10 6 5 1", undefined, fall, 2.7);
}

function sitter(
  p: Ink,
  skin: string,
  shadow: string,
  hair: string,
  shirt: string,
  collar: string,
  person: Portrait,
  tilt: number = 0,
  gaze: number = 0,
  headScale = 1,
) {
  p.path("M -41 -9 Q -72 -7 -93 33 Q -111 70 -113 128 L 92 128 Q 95 65 77 39 Q 63 14 19 -2 L 4 -12 Z", shirt);
  p.path("M -45 -6 Q -28 14 -5 16 Q 7 15 18 4 L 29 9 L 12 29 Q -19 26 -49 0 Z", collar);
  p.path("M -69 22 Q -94 53 -92 102 M 52 29 Q 71 58 75 82", undefined, collar, 3);
  profile(p.at(0, 0, headScale, tilt), skin, shadow, hair, person, gaze);
  if (person === "sitter") {
    p.path("M 11 -133 C 40 -144 43 -120 32 -107 Q 27 -100 22 -106 Q 36 -122 20 -125", undefined, hair, 6);
  }
}

function hand(p: Ink, skin: string, edge: string, cuff: string, surface: "palm" | "back" = "palm") {
  p.path(
    "M -19 60 L -20 35 Q -21 24 -30 14 L -46 -2 Q -51 -9 -47 -14 Q -43 -18 -37 -12 L -24 0 Q -20 3 -20 -4 L -26 -47 Q -27 -56 -21 -57 Q -15 -58 -14 -49 L -9 -18 L -10 -58 Q -11 -69 -5 -70 Q 1 -71 2 -61 L 4 -19 L 7 -55 Q 8 -64 13 -64 Q 19 -62 18 -54 L 15 -15 L 21 -40 Q 23 -47 27 -46 Q 32 -44 30 -37 L 24 -5 Q 23 21 14 32 L 15 60 Z",
    skin,
    edge,
    2.3,
  );
  if (surface === "palm") {
    p.path("M -19 9 Q -8 13 -5 23 M -10 1 Q 0 7 11 2 M -20 -35 L -15 -36 M -6 -43 L -1 -43 M 9 -38 L 14 -37", undefined, blend(edge,skin,.27), 2);
  } else {
    const nail = blend(skin,"#eed2b8",.54);
    p.path("M -22 -52 L -20 -46 M -5 -64 L -4 -57 M 13 -58 L 12 -52 M 26 -41 L 25 -37",undefined,nail,2.6);
    p.path("M -11 -12 Q -9 1 -8 12 M 8 -12 Q 6 -1 5 11",undefined,blend(skin,edge,.34),1.7);
  }
  p.path("M -23 49 Q 0 54 17 49 L 20 70 L -25 70 Z", cuff, edge, 2);
}

function armTo(p: Ink, shoulder: Point, elbow: Point, wrist: Point, cloth: string, trim: string, w: number = 29) {
  const drawLimb = (from: Point, to: Point, start: number, end: number) => {
    const dx = to[0] - from[0], dy = to[1] - from[1];
    const length = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / length, ny = dx / length;
    p.poly([
      [from[0] + nx * start, from[1] + ny * start],
      [to[0] + nx * end, to[1] + ny * end],
      [to[0] - nx * end, to[1] - ny * end],
      [from[0] - nx * start, from[1] - ny * start],
    ], cloth);
    return [nx, ny] as const;
  };
  const atShoulder = w * .56, atElbow = w * .46, atCuff = w * .31;
  drawLimb(shoulder, elbow, atShoulder, atElbow);
  const [nx, ny] = drawLimb(elbow, wrist, atElbow, atCuff);
  p.oval(...shoulder, atShoulder, atShoulder, cloth);
  p.oval(...elbow, atElbow, atElbow, cloth);
  const seam = .64;
  p.line([
    [elbow[0] + nx * atElbow * seam, elbow[1] + ny * atElbow * seam],
    [wrist[0] + nx * atCuff * seam, wrist[1] + ny * atCuff * seam],
  ], trim, 2.4);
}

function bentJoint(a: Point, b: Point, upper: number, lower: number, side: number): Point {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const reach = Math.max(1, Math.hypot(dx,dy));
  const along = Math.min(upper,(reach * reach + upper * upper - lower * lower) / (2 * reach));
  const bend = Math.sqrt(Math.max(0, upper * upper - along * along)) * side;
  return [a[0] + (dx * along - dy * bend) / reach, a[1] + (dy * along + dx * bend) / reach];
}

const curlSegments = [
  [
    [3, -42],
    [29, -55],
    [26, -31],
  ],
  [
    [26, -31],
    [24, -21],
    [18, -24],
  ],
  [
    [18, -24],
    [24, -33],
    [16, -35],
  ],
] as const;

function graphiteTip(progress: number): Point {
  const along = Math.max(0, Math.min(1, progress)) * curlSegments.length;
  const section = Math.min(curlSegments.length - 1, Math.floor(along));
  const [a, b, c] = curlSegments[section];
  const t = along - section,
    s = 1 - t;
  return [s * s * a[0] + 2 * s * t * b[0] + t * t * c[0], s * s * a[1] + 2 * s * t * b[1] + t * t * c[1]];
}

function drawForelock(p: Ink, progress: number, color: string, width: number) {
  const points: Point[] = [];
  for (let i = 0; i < curlSegments.length; i++) {
    const extent = Math.max(0, Math.min(1, progress * curlSegments.length - i));
    if (!extent) break;
    const steps = Math.ceil(7 * extent);
    for (let k = 0; k <= steps; k++) {
      points.push(graphiteTip((i + (extent * k) / steps) / curlSegments.length));
    }
  }
  if (points.length > 1) p.line(points, color, width);
}

function mixPoint(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function writingHand(p: Ink, target: Point, idle: Point, reach: number) {
  const travel = ease(reach, 0.28, 1),
    grasp = ease(reach, 0, 0.3);
  const tip = mixPoint([170, 398], target, travel);
  const pencil = p.at(...tip, 1, -8 + 47 * travel);
  const fingers = mixPoint(idle, pencil.xy(-16, -1), grasp);
  const wrist: Point = [fingers[0] - 12, fingers[1] + 2];
  armTo(p, [223, 265], [242 - 43 * grasp + 32 * travel, 317 + 12 * grasp], wrist, "#66888a", "#a8b9a2", 24);
  pencil.poly(
    [
      [-1, 0],
      [-9, -2],
      [-54, -2],
      [-56, 0],
      [-54, 2],
      [-9, 2],
    ],
    "#bd875c",
  );
  pencil.line(
    [
      [-53, -1],
      [-10, -1],
    ],
    "#e0af72",
    1.5,
  );
  pencil.poly(
    [
      [-9, -2],
      [0, 0],
      [-9, 2],
    ],
    "#e9c99e",
  );
  pencil.poly(
    [
      [-4, -1.2],
      [0.7, 0],
      [-4, 1.2],
    ],
    "#514451",
  );
  pencil.line(
    [
      [-54, -1],
      [-57, -1],
    ],
    "#cf9293",
    3.5,
  );
  const hand = p.at(...fingers, 1, -6 + 12 * travel);
  hand.path("M -17 -7 Q -7 -12 3 -6 L 11 -3 Q 14 0 10 3 L 3 1 Q 9 4 6 7 Q -8 12 -17 6 Z", "#e3b598");
  hand.path("M -3 -4 Q 3 -4 9 0 M 0 3 Q 4 6 7 4", undefined, "#ad7c71", 2);
}

function paperPortrait(p: Ink, bun: boolean, develop: number, pencil: number, forelock: number) {
  const graph = blend("#9f8281", "#514951", pencil);
  const soft = blend("#bfaa95", "#806b73", pencil);
  const weight = 0.74 + 0.63 * pencil;
  p.path(
    "M -35 42 Q -27 27 -11 23 L -7 15 Q -22 13 -25 -4 Q -28 -35 -7 -42 Q 13 -47 24 -30 L 23 -13 L 30 -4 L 24 0 Q 24 10 17 13 L 10 15 L 10 23 Q 29 27 39 42",
    undefined,
    graph,
    2.7 * weight,
  );
  p.path("M -30 -3 C -42 -42 -8 -58 13 -44 Q 29 -42 24 -28 Q 12 -33 6 -30 Q -4 -16 -13 -16 L -18 -7", undefined, graph, 4 * weight);
  if (bun) {
    p.oval(-33, -20, 13, 13, "#98807c", graph, 2);
    p.path("M -27 -7 Q -25 -27 -3 -41 M -22 -13 Q -17 -28 -2 -33", undefined, graph, 2.4);
  } else {
    drawForelock(p, forelock, graph, 4.4 * weight);
    if (develop > 0)
      p.path("M -24 -4 Q -17 17 6 18 L 15 14 M 5 -17 Q 12 -23 20 -18", undefined, blend("#dfc9a6", graph, develop), 3 * weight);
  }
  if (develop) {
    const graphite = blend("#dfc9a6", graph, develop);
    p.path("M 11 -15 Q 16 -19 20 -16", undefined, graphite, 2.7 * weight);
    p.path("M 12 -11 L 18 -11 M 16 4 Q 20 7 23 4", undefined, graphite, 2 * weight);
    p.path("M -33 39 Q -17 35 -10 27 M -15 23 Q 1 38 10 23", undefined, blend("#dfc9a6", soft, develop), 2.5 * weight);
  }
  p.path("M -27 11 Q -40 -20 -23 -40 M -40 38 Q -28 23 -15 21", undefined, soft, 1.6);
}

export function portraits(p: Ink, t: number, options: PaintingOptions = {}) {
  p.rect(0, 0, 960, 540, "#363844");
  p.rect(32, 17, 896, 280, "#67585e");
  p.rect(44, 26, 872, 260, "#434250");
  for (const x of [120, 299, 520, 735] as const) {
    p.line(
      [
        [x, 30],
        [x - 13, 280],
      ],
      "#55535c",
      4,
    );
  }
  const a = ease(t, 0.28, 0.63);
  const b = ease(t, 0.47, 0.76);
  sitter(p.at(195, 228, 1.1, 7 - 7 * b), "#e3b598", "#b98177", "#503c44", "#66888a", "#a8b9a2", "illustrator", 7 - 9 * b, 1 - 1.8 * b);
  sitter(p.at(765, 228, 1.1, 7 - 7 * a, -1), "#c89376", "#9c6964", "#392f3a", "#985f68", "#c58b81", "sitter", 7 - 9 * a, 1 - 1.8 * a);
  p.poly(
    [
      [0, 320],
      [960, 307],
      [960, 540],
      [0, 540],
    ],
    "#996f62",
  );
  for (let i = 0; i < 16; i++) {
    const y = 342 + i * 15;
    p.path(`M 0 ${y} Q 228 ${y - 22} 429 ${y - 14} Q 753 ${y + 1} 963 ${y - 33}`, undefined, i % 3 ? "#83655f" : "#bb8674", 2.5);
  }
  for (const [i, [x, y]] of (
    [
      [116, 332],
      [826, 331],
      [124, 374],
      [718, 370],
      [405, 448],
      [830, 446],
      [202, 489],
      [678, 408],
    ] as const
  ).entries()) {
    p.oval(x, y, 9 + (i % 4), 3, i % 2 ? "#657f80" : "#d8b990");
  }
  const reach = options.pencilReach ?? ease(t, 0.3, 0.44) * (1 - ease(t, 0.54, 0.63));
  let targetPoint: Point = [317, 360];
  let restingHand: Point = [234, 374];
  const board = p.at(643,406-38*a,1,14-14*a);
  const grip = board.xy(90,-52-25*a);
  armTo(p,[742,264],[761,306+16*(1-a)],[grip[0]+5,grip[1]+5],"#985f68","#c58b81",25);
  for (const [n, [x, up, rotation]] of (
    [
      [317, b, -13 + 12 * b],
      [643, a, 14 - 14 * a],
    ] as const
  ).entries()) {
    const q = p.at(x, 406 - 38 * up, 1, rotation);
    const height = 52 + 25 * up;
    const pageTip = (n === 0 ? 2 : -1.7) * (options.paperBreath ?? 0);
    q.poly(
      [
        [-112, -height + 4],
        [110, -height + 8 + pageTip],
        [120, height + 9],
        [-123, height + 7],
      ],
      "#584551",
    );
    q.poly(
      [
        [-110, -height],
        [111, -height + 2 + pageTip],
        [117, height - 1],
        [-121, height],
      ],
      "#dfc9a6",
      "#f2deb5",
      4,
    );
    for (let j = 0; j < 10; j++) {
      q.line(
        [
          [-91 + j * 19, -height],
          [-92 + j * 19, -height + 9],
        ],
        "#7c6864",
        3,
      );
    }
    const develop = n === 0 ? ease(t, 0.49, 0.57) : ease(t, 0.29, 0.36);
    const written = options.forelock ?? develop;
    const sy = (1.28 * height) / 77;
    const drawing = q.at(4, 2, sy, 0, ((n ? 1 : -1) * 1.28) / sy);
    paperPortrait(drawing, n === 1, develop, options.pencilWeight ?? 0.5, written);
    if (n === 1) {
      const grip = q.at(88,-height+2,1,3);
      grip.path("M 13 3 Q 17 -5 12 -9 Q 8 -12 5 -8 Q 0 -12 -4 -7 Q -9 -9 -12 -4 L -13 4 Q -13 8 -10 8 Q -7 9 -6 5 Q -5 10 -2 9 Q 0 9 1 5 Q 2 9 5 7 L 7 3 Z", "#cc9b80");
      grip.path("M -6 -3 L -7 4 M 0 -4 L 0 4 M 6 -4 L 5 2",undefined,"#9d7268",1.6);
    }
    if (n === 0) {
      targetPoint = drawing.xy(...graphiteTip(written));
      restingHand = q.xy(-73, -height + 2);
    }
  }
  writingHand(p, targetPoint, restingHand, reach);
  p.oval(474, 444, 27, 8, "#574951");
  p.path("M 449 439 L 445 386 Q 473 376 497 383 L 494 438 Q 474 451 449 439 Z", "#557778", "#b9bca3", 3);
  for (let j = 0; j < 5; j++) {
    const x = 453 + 8 * j;
    p.line(
      [
        [x, 386],
        [x - 17 + j * 6, 336 - (j % 3) * 10],
      ],
      ["#c9977c", "#dfc49c", "#6b5660", "#b6796e", "#9eaa9a"][j],
      4,
    );
  }
}

export function along(p: Ink, t: number, options: PaintingOptions = {}) {
  p.rect(0, 0, 960, 540, "#414b58");
  const travel = ease(t, 0.13, 0.95);
  const wx = 444 + 242 * travel;
  const walkerStart = 258;
  const mx = walkerStart + 137 * ease(t, 0.16, 0.71);
  for (let x = -20; x < 1000; x += 170) {
    p.poly(
      [
        [x, 0],
        [x + 13, 0],
        [x + 111, 70],
        [x + 93, 70],
      ],
      "#707378",
    );
  }
  p.rect(0, 59, 960, 311, "#657f80");
  p.rect(0, 264, 960, 92, "#73918d");
  p.rect(0, 331, 960, 12, "#daa778");
  for (const n of [-2, -1, 0, 1, 2] as const) {
    const x = wx - 91 + n * 241;
    p.rect(x - 9, 94, 201, 166, "#3b4f58");
    p.rect(x, 104, 182, 143, n ? "#819693" : "#3e5260");
    if (n) {
      p.poly(
        [
          [x + 3, 235],
          [x + 77, 107],
          [x + 119, 107],
          [x + 52, 244],
        ],
        "#9daaa1",
      );
      p.line(
        [
          [x + 90, 106],
          [x + 90, 248],
        ],
        "#4f6369",
        7,
      );
    }
    p.rect(x - 9, 248, 201, 10, "#c0b49d");
  }
  p.rect(0, 358, 960, 182, "#70636c");
  p.path("M 0 374 L 960 360 L 960 381 L 0 406 Z", blend("#ac9385", "#f2d2a1", options.platformLight ?? 0.58));
  for (let j = 0; j < 9; j++) {
    p.line(
      [
        [-52 + j * 147, 540],
        [94 + j * 109, 392 - j * 1.8],
      ],
      "#4e4857",
      3,
    );
  }
  p.line(
    [
      [0, 478],
      [960, 450],
    ],
    "#89767a",
    4,
  );
  let q = p.at(wx + 17, 191, 0.65, 0, -1);
  sitter(q, "#e1ae91", "#ad7873", "#453646", "#b3797b", "#e0aa95", "traveller", 0, .6, .61);
  const meet = ease(t, 0.26, 0.56);
  const her = wx - 71;
  const hersY = 254 - 61 * meet;
  const herPalm = p.at(her, hersY, 0.39, -8);
  const passengerShoulder: Point = [wx - 1, 202], passengerWrist = herPalm.xy(-2,56);
  armTo(p, passengerShoulder, bentJoint(passengerShoulder,passengerWrist,57,53,-1), passengerWrist, "#b3797b", "#dba590", 17);
  hand(herPalm, "#e6bba1", "#946b6a", "#bd8685");
  p.rect(wx - 97, 253, 201, 11, "#657f80");
  p.rect(wx - 97, 264, 201, 51, "#73918d");
  p.line(
    [
      [wx - 99, 253],
      [wx + 101, 253],
    ],
    "#d1b698",
    5,
  );
  q = p.at(mx, 267, 0.96);
  const travelled = (mx - walkerStart) / .96, stride = 103;
  for (const [s, colour] of [
    [-1, "#33394a"],
    [1, "#485161"],
  ] as const) {
    const phase = (travelled / stride + (s < 0 ? .22 : .72)) % 1;
    const swing = Math.max(0,(phase-.57)/.43);
    const swingTravel = swing*swing*(3-2*swing);
    const ankle: Point = [stride*(.285-phase+swingTravel) + s*7,182-15*Math.sin(Math.PI*swing)**2];
    const hip: Point = [-6+s*9,36];
    const [kx,ky] = bentJoint(hip,ankle,80,77,-1);
    const [ax,ay] = ankle;
    q.path(
      `M ${hip[0]-20} 30 L ${hip[0]+20} 31 L ${kx+12} ${ky-3} Q ${kx+14} ${ky+1} ${kx+9} ${ky+10} L ${ax+9} ${ay+1} L ${ax-8} ${ay} L ${kx-13} ${ky+4} Z`,
      colour,
    );
    q.path(`M ${ax-8} ${ay-4} L ${ax+9} ${ay-4} Q ${ax+16} ${ay+4} ${ax+29} ${ay+6} Q ${ax+34} ${ay+8} ${ax+30} ${ay+12} L ${ax-10} ${ay+12} Z`, s<0?"#9b9290":"#c4b49d");
  }
  const swing = Math.sin(2*Math.PI*(travelled/stride+.22));
  const nearBack:Point=[mx-22,218], backWrist:Point=[mx-35-17*swing,329+5*swing];
  armTo(p, nearBack, bentJoint(nearBack,backWrist,62,57,1), backWrist, "#434e60","#809196",19);
  p.path(`M ${backWrist[0]-4} ${backWrist[1]-1} Q ${backWrist[0]-8} ${backWrist[1]+9} ${backWrist[0]-4} ${backWrist[1]+15} Q ${backWrist[0]+3} ${backWrist[1]+19} ${backWrist[0]+4} ${backWrist[1]+9} L ${backWrist[0]+4} ${backWrist[1]} Z`, "#a77a6d");
  const body = p.at(mx, 207);
  body.path("M -12 -1 Q -29 2 -39 12 Q -47 24 -44 44 L -42 82 L -49 105 Q -22 117 28 109 L 38 103 L 32 67 Q 37 32 24 14 Q 15 6 7 4 Z", "#46566a");
  body.path("M -17 1 L -4 10 L 7 5 L 16 8 L 4 21 L -10 16 Z", "#97a69e");
  body.path("M 0 21 Q 6 56 6 96 M -38 73 L -23 70", undefined, "#718188", 2.2);
  profile(body.at(0,0,.39,-2), "#b8826f", "#895e5b", "#423944", "walker", -.5);
  const mxhand = her - 72 * (1 - meet) - Math.max(0, (travel - 0.65) * 242);
  const hisY = 288 - 95 * meet;
  const shoulder: Point = [mx + 20, 218], hisPalm = p.at(mxhand,hisY,.41,-9);
  const wrist = hisPalm.xy(-2,56);
  armTo(p, shoulder, bentJoint(shoulder,wrist,70,66,1), wrist, "#526075", "#a1aba8", 22);
  hand(hisPalm, "#c6937e", "#715b5a", "#75918e", "back");
}

export function signal(p: Ink, t: number, options: PaintingOptions = {}) {
  const screenLight = options.screenGlow ?? 0.5;
  const glass = blend("#39465c", "#617e8b", screenLight);
  const seaSwell = 3 * (options.seaSwell ?? 0);
  p.rect(0, 0, 960, 540, "#393446");
  p.poly(
    [
      [0, 0],
      [551, 0],
      [499, 314],
      [0, 406],
    ],
    "#4a424d",
  );
  p.path("M 0 373 Q 197 331 449 373 Q 692 311 960 362 L 960 540 L 0 540 Z", "#745c64");
  for (let j = 0; j < 10; j++) {
    const x = -64 + j * 105;
    p.path(`M ${x} 541 Q ${x + 62} 468 ${x + 137} 451`, undefined, "#92737a", 4);
  }
  p.line(
    [
      [117, 308],
      [117, 146],
    ],
    "#b7987c",
    7,
  );
  p.oval(117, 309, 44, 7, "#9e8272");
  p.path("M 58 161 L 86 97 L 145 97 L 176 161 Q 125 178 58 161 Z", "#d4ad87", "#e7c29a", 3);
  p.oval(117, 162, 56, 7, "#f1cda0");
  p.rect(207, 88, 374, 312, "#232738");
  p.rect(217, 100, 354, 286, glass);
  p.oval(276, 156, 34, 34, "#a7b7ad", "#728994", 5);
  p.oval(276, 156, 25, 24, "#6b8393");
  p.path(
    `M 254 ${160 + seaSwell} Q 266 ${155 - seaSwell} 277 ${160 - 0.5 * seaSwell} Q 285 ${162 + seaSwell} 299 ${156 + 0.8 * seaSwell}`,
    undefined,
    "#c4c6af",
    4,
  );
  const there = ease(t, 0.27, 0.5) * (1 - ease(t, 0.72, 0.86));
  const here = ease(t, 0.45, 0.64) * (1 - ease(t, 0.81, 0.96));
  p.insideRect(217, 100, 354, 286, () => {
    const q = p.at(357, 299, 0.94);
    sitter(q, "#dca789", "#ac766c", "#423441", "#7c8784", "#c4c0a6", "sailor", 0, .3);
    const shoulder: Point = [388, 304];
    const palm = p.at(468, 332 - 80 * there, .63), wrist = palm.xy(-2,56);
    armTo(p, shoulder, bentJoint(shoulder,wrist,69,61,1), wrist, "#809593", "#aec5ba", 23);
    hand(palm, blend("#c99b8d", "#f2d2b4", screenLight), blend("#648395", "#9ccec9", screenLight), "#a6bcb4");
  });
  p.path("M 209 89 L 577 89 L 577 394 L 209 394 Z", undefined, "#aac1bd", 6);
  p.oval(395, 94, 2, 2, "#939daa");
  p.path("M 186 396 L 604 396 L 623 411 L 168 411 Z", "#8b8690");
  sitter(p.at(777, 329, 1.56, -5, -1), "#be8973", "#926767", "#463446", "#9b656f", "#d69c91", "caller", 0, .45);
  const print = options.printStrength ?? ease(t, 0.81, 0.92);
  if (print > 0.01) {
    const color = blend(glass, "#b0c2b8", print * (0.42 + 0.48 * screenLight));
    for (const [x, y] of [
      [469, 215],
      [478, 211],
      [485, 220],
    ] as const) {
      p.path(
        `M ${x - 2.3} ${y + 4} Q ${x - 4} ${y - 4} ${x} ${y - 4} Q ${x + 3} ${y - 3} ${x + 2.5} ${y + 1}`,
        undefined,
        color,
        2.4,
      );
    }
  }
  const [lx, ly] = [610 - 139 * here, 353 - 100 * here];
  const shoulder: Point = [735, 353];
  const palm = p.at(lx, ly, .6), wrist = palm.xy(-2,56);
  armTo(p, shoulder, bentJoint(shoulder,wrist,148,130,-1), wrist, "#ab7379", "#cf9d90", 33);
  hand(palm, "#d39b81", "#926b65", "#c68d8c", "back");
}
