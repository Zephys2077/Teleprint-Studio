import type { Ink } from "./ink";
import { ease, type PaintingOptions, blend, range, GINGER, BLUE } from "./palette";

function head(p: Ink, coat: readonly string[], groom = 0, shut = 0) {
  const [fur, shade, light, ear] = coat;
  p.path(
    "M -25 -12 L -25 -41 Q -21 -43 -7 -28 Q 0 -30 7 -27 L 17 -44 Q 20 -45 21 -21 Q 30 -16 31 -7 L 40 0 Q 41 6 34 8 Q 33 17 23 20 L 14 24 Q 1 28 -14 20 Q -29 12 -25 -12 Z",
    fur,
    shade,
    2.7,
  );
  p.path("M -21 -33 L -10 -23 L -20 -19 Z", ear);
  p.path("M 16 -35 L 17 -22 L 9 -23 Z", ear);
  p.path("M -24 -17 Q -20 -21 -16 -18 Q -21 -7 -18 -1 Q -12 11 -5 14 L -8 18 Q -26 10 -24 -9 Z", blend(fur, shade, 0.48));
  p.path("M 1 -18 Q 11 -23 22 -16 L 29 -9 Q 17 -15 8 -9 Z", blend(fur, light, 0.68));
  p.path("M 8 -26 L 15 -24 Q 10 -12 3 -12 Q 6 -19 8 -26 Z", shade);
  p.path("M -2 -25 L 3 -26 Q 0 -16 -8 -13 Z", shade);
  p.path("M 8 6 Q 24 4 30 -1 L 36 1 Q 40 7 32 11 Q 27 20 13 21 Q 8 21 1 18 Z", light);
  p.path("M 32 0 Q 40 -1 41 2 L 35 6 Z", shade);
  const open = 1 - shut;
  if (open > 0.03) {
    p.path(`M 15 -9 Q 20 ${-8 - 6 * open} 27 -9 Q 23 ${-7 + 4 * open} 18 ${-7 + 2 * open} Z`, light);
    p.path(`M 22 ${-8 - 3 * open} L 22 ${-8 + 3 * open}`, undefined, "#383947", 2);
  }
  p.path(`M 16 -9 Q 21 ${-15 + 11 * shut} 27 -8`, undefined, "#403442", 1.8 + shut);
  p.path("M 0 1 Q -8 2 -16 1 M 3 6 Q -7 10 -15 8", undefined, shade, 2.1);
  p.path("M 35 6 Q 34 10 30 10 Q 26 13 22 11 M 30 14 Q 26 18 21 17", undefined, blend(fur, shade, 0.76), 1.45);
  for (const [xx, yy] of [
    [18, 5],
    [23, 4],
    [20, 9],
    [27, 7],
    [26, 12],
  ] as const) {
    p.oval(xx, yy, 0.85, 0.8, shade);
  }
  for (const [dx, dy] of [
    [26, 0],
    [29, 5],
    [23, 10],
  ] as const) {
    p.path(`M ${dx} ${dy} Q 38 ${dy - 1 + .17 * dy} ${54 - .3 * dy} ${dy - 3 + .82 * dy}`, undefined, light, 1.4);
  }
  if (groom > 0.03) {
    p.path(`M 33 8 Q ${43 + 5 * groom} ${7 + 7 * groom} ${37 + 4 * groom} ${11 + 11 * groom} Q 34 ${17 + 7 * groom} 32 11 Z`, ear);
  }
}

function leaf(p: Ink, x: number, y: number, angle: number, k: number) {
  const l = p.at(x, y, k, angle);
  l.path("M 0 0 Q 14 -26 48 -14 Q 36 10 0 0 Z", "#688a78", "#a7ad85", 2);
  l.path("M 2 0 Q 24 -7 44 -13", undefined, "#3e635e", 2.1);
}

function floorTiles(p: Ink) {
  p.rect(0, 294, 960, 246, "#a6756e");
  p.rect(0, 289, 960, 10, "#c29781");
  for (const [row, [y, deep, step]] of (
    [
      [302, 24, 98],
      [330, 35, 126],
      [369, 51, 153],
      [425, 65, 182],
      [497, 78, 202],
    ] as const
  ).entries()) {
    p.line(
      [
        [0, y - 3],
        [960, y - 3],
      ],
      "#765c62",
      3,
    );
    for (const [i, x] of range(-220 + 35 * (row % 2), 1150, step).entries()) {
      const shade = ["#839e95", "#bd8d78", "#95a79a", "#ae7e6e"][(i + row) % 4];
      p.poly(
        [
          [x + 4, y],
          [x + step - 6, y],
          [x + step - 19, y + deep],
          [x - 9, y + deep],
        ],
        shade,
      );
      if ((i + row) % 3 === 2) {
        const q = p.at(x + step * 0.36, y + deep * 0.53);
        q.poly(
          [
            [-19, 0],
            [1, -0.24 * deep],
            [20, 0],
            [1, 0.24 * deep],
          ],
          "#b9bd9e",
        );
        q.poly(
          [
            [-8, 0],
            [1, -0.12 * deep],
            [9, 0],
            [1, 0.12 * deep],
          ],
          "#839384",
        );
      }
    }
  }
}

function citrusWall(p: Ink) {
  p.rect(0, 0, 960, 286, "#394f52");
  for (let i = 0; i < 8; i++) {
    const x = i * 136 - 16;
    p.rect(x, 0, 6, 287, "#52645c");
  }
  for (const y of [66, 178, 273] as const) {
    p.line(
      [
        [0, y],
        [960, y - 4],
      ],
      "#465b58",
      3,
    );
  }
  for (const flip of [-1, 1] as const) {
    const q = p.at(flip === 1 ? 0 : 960, 0, 1, 0, flip);
    q.path("M -25 320 C 37 232 34 192 41 143 Q 49 68 101 15 L 102 -10", undefined, "#79675c", 20);
    q.path("M 24 209 Q 51 167 160 156 Q 225 153 272 108", undefined, "#8a795f", 6);
    q.path("M 44 130 Q 111 73 254 67 Q 393 61 455 10", undefined, "#8f7c63", 9);
    for (let j = 0; j < 17; j++) {
      const xx = 59 + 23 * j;
      const yy = 104 - 44 * Math.sin((j + 1) * 0.2) - 0.075 * j * j;
      leaf(q, xx, yy, (j % 2 ? -65 : 24) + 9 * Math.cos(j), 0.68 + 0.16 * Math.sin(j * 1.7));
      if ([1, 4, 9, 13].includes(j)) {
        const r = 12 + 2 * (j % 3);
        q.path(`M ${xx + 1} ${yy} Q ${xx - 2} ${yy + 19} ${xx + 6} ${yy + 23}`, undefined, "#a0a278", 3);
        q.oval(xx + 7, yy + 25, r, r + 1, "#d58c51", "#a86c51", 2);
        q.path(`M ${xx - 4} ${yy + 25} Q ${xx - 4} ${yy + 17} ${xx + 2} ${yy + 16}`, undefined, "#efba74", 2.8);
      }
    }
    for (let j = 0; j < 7; j++) {
      leaf(q, 33 + 32 * j, 204 - 7 * j, j % 2 === 0 ? -19 : -76, 0.75);
    }
  }
}

function restingBody(p: Ink, coat: readonly string[], reach: number = 0, fold: number = 0) {
  const [fur, shade, light, ear] = coat;
  p.path("M -135 -23 C -163 -5 -198 -5 -201 -32 Q -204 -54 -195 -55 Q -188 -51 -190 -41 C -189 -19 -167 -20 -146 -31 Z", shade);
  p.path("M -193 -43 Q -198 -22 -180 -15", undefined, blend(shade, fur, 0.55), 5);
  p.path(
    "M -147 -68 Q -117 -88 -86 -75 C -64 -69 -34 -78 -19 -90 Q -2 -102 17 -78 Q 32 -50 16 -25 Q 4 -7 -24 -5 L -132 -4 C -179 -2 -179 -47 -147 -68 Z",
    fur,
    shade,
    2.5,
  );
  p.path(
    "M -157 -45 Q -137 -68 -116 -65 Q -102 -63 -100 -50 Q -112 -61 -131 -47 Q -158 -23 -137 -14 Q -117 -5 -90 -8 L -67 -6 L -137 -5 Q -171 -6 -157 -45 Z",
    blend(fur, shade, 0.47),
  );
  p.path(
    "M -142 -67 Q -127 -77 -103 -73 Q -79 -67 -56 -71 Q -33 -74 -21 -87 Q -24 -71 -40 -65 Q -64 -56 -92 -63 Q -121 -74 -142 -67 Z",
    blend(fur, light, 0.47),
  );
  p.path("M -135 -21 Q -118 -51 -103 -47 Q -96 -43 -106 -37 Q -123 -34 -135 -21 Z", blend(fur, light, 0.43));
  p.path("M -65 -60 Q -36 -75 -22 -83 Q -25 -61 -41 -56 L -37 -58 Q -39 -46 -52 -36", blend(fur, light, 0.42));
  p.path(
    "M -20 -83 Q -4 -100 11 -84 Q 22 -70 20 -54 Q 17 -36 6 -31 L -8 -33 Q 3 -46 -1 -53 L -9 -45 Q -5 -57 -10 -59 L -18 -52 Q -12 -68 -20 -83 Z",
    blend(fur, light, 0.39),
  );
  for (const [x, y, k] of [
    [-138, -68, 10],
    [-123, -75, 13],
    [-106, -75, 12],
    [-73, -68, 12],
    [-60, -70, 11],
    [-49, -72, 12],
  ] as const) {
    p.path(`M ${x} ${y} Q ${x + 6} ${y + 5} ${x + k} ${y + 19} Q ${x + 1} ${y + 11} ${x - 4} ${y + 2} Z`, shade);
  }
  for (const [x, y, k] of [
    [-137, -51, 12],
    [-148, -43, 12],
    [-151, -34, 10],
  ] as const) {
    p.path(`M ${x} ${y} Q ${x + k} ${y - 5} ${x + k + 14} ${y + 1} Q ${x + k} ${y} ${x} ${y + 4} Z`, blend(fur, shade, 0.62));
  }
  p.path("M -118 -40 Q -96 -55 -84 -41 Q -72 -28 -94 -15 L -64 -15 Q -51 -13 -51 -5 L -105 -6", undefined, shade, 3);
  p.path("M -101 -13 Q -82 -17 -71 -15 Q -58 -15 -55 -10 Q -51 -7 -57 -6 L -86 -7 Q -95 -6 -101 -9 Z",blend(fur,light,.26));
  p.path("M -64 -12 Q -60 -10 -60 -7 M -70 -12 Q -66 -10 -66 -7",undefined,blend(fur,shade,.63),1.4);
  p.path(
    "M -10 -47 Q -20 -29 -10 -20 L 20 -14 Q 31 -13 30 -7 Q 29 -4 18 -4 L -19 -7 Q -30 -10 -27 -29 Z",
    blend(fur, shade, 0.27),
    shade,
    2.2,
  );
  const end = 25 + 31 * reach - 12 * fold;
  p.path(
    `M 10 -47 Q -1 -36 4 -25 Q 17 -15 ${end - 3} -12 Q ${end + 9} -13 ${end + 10} -6 Q ${end + 9} -2 ${end} -2 L ${end - 32} -5 Q -10 -8 -15 -20 L -12 -35`,
    fur,
    shade,
    2.5,
  );
  p.path(`M ${end-19} -11 Q ${end-7} -13 ${end} -10 Q ${end+4} -9 ${end+6} -6 Q ${end-3} -8 ${end-12} -7 Z`,blend(fur,light,.36));
  for (const j of [0, 5] as const) {
    p.path(`M ${end + j} -9 Q ${end + 1 + j} -5 ${end - 1 + j} -3`, undefined, shade, 1.7);
  }
  for (let j = 0; j < 3; j++) {
    const x = 4 + j * 8;
    p.path(`M ${x} ${-20 + j * 2} L ${x - 2} ${-16 + j * 2}`, undefined, shade, 2.2);
  }
}

function calicoFace(p: Ink, content = 0) {
  const [milk, amber, black, edge] = ["#ecdfbb", "#c78a60", "#514854", "#9c8e86"];
  p.path(
    "M -51 -18 Q -55 -40 -51 -65 Q -48 -72 -43 -68 L -17 -47 Q -2 -54 20 -46 L 46 -68 Q 52 -72 54 -62 L 54 -22 Q 65 -7 56 12 Q 49 32 27 38 L 8 45 Q -3 49 -13 44 Q -45 42 -55 20 Q -65 0 -51 -18 Z",
    milk,
    edge,
    3,
  );
  p.path(
    "M -50 -20 Q -54 -47 -50 -65 Q -48 -71 -44 -66 L -17 -46 Q -4 -46 7 -40 Q 4 -26 -7 -17 Q -13 -12 -14 1 Q -15 12 -31 13 Q -45 12 -57 3 Q -60 -9 -50 -20 Z",
    amber,
  );
  p.path("M 18 -45 L 44 -67 Q 52 -74 53 -61 L 53 -20 Q 61 -10 60 -2 Q 45 -1 36 -8 Q 25 -13 22 -21 Q 15 -39 6 -40 Z", black);
  p.path("M -46 -57 L -24 -42 L -44 -32 Z", "#d39e91");
  p.path("M 32 -43 L 49 -59 L 48 -35 Z", "#ca9a97");
  p.path("M -18 -44 Q -14 -39 -18 -30 Q -12 -36 -13 -43 Z", "#8a685d");
  p.path("M -29 -43 Q -25 -38 -30 -32 Q -24 -33 -22 -40 Z", "#92715f");
  p.path("M -43 -8 Q -29 -20 -15 -6 Q -27 -4 -40 -7 Z", "#d9c59b");
  p.path("M 15 -9 Q 29 -19 42 -9 Q 31 -7 20 -6 Z", "#d8d1aa");
  const open = 1 - content;
  for (const x of [-29, 28]) {
    p.oval(x, -5, 8, 4.7 * open, "#afa977");
    p.oval(x, -5, 2.4, 4.7 * open, "#423d45");
    p.oval(x + 2, -5 - open, 1.1 * open, 1.1 * open, "#f3e1c7");
  }
  p.path(`M -43 -6 Q -31 ${-15 + 19 * content} -16 -5 M 14 -6 Q 29 ${-15 + 19 * content} 42 -8`, undefined, "#55424b", 1.4 + 2 * content);
  p.path("M -8 11 Q -4 8 0 11 Q 4 8 9 11 Q 7 16 0 19 Q -6 15 -8 11 Z", "#ae8282");
  p.path("M 0 19 Q -2 27 -12 25 M 0 20 Q 3 26 13 24", undefined, "#8e7371", 2);
  p.path("M -13 29 Q -6 33 0 29 Q 6 32 12 28 Q 6 37 -2 36 Q -9 36 -13 29 Z", "#ded0b2");
  for (const s of [-1, 1] as const) {
    for (let i = 0; i < 3; i++) {
      const yy = 13 + 5 * i;
      p.path(`M ${s * 22} ${yy} Q ${s * 43} ${yy - 5 + i} ${s * (65 + 3 * i)} ${yy - 9 + i * 6}`, undefined, "#c4b49e", 2);
    }
    for (const [x, y] of [
      [15, 15],
      [20, 18],
      [16, 21],
      [24, 14],
    ] as const) {
      p.oval(s * x, y, 1, 1, "#a08e84");
    }
  }
}

export function orange(p: Ink, t: number, options: PaintingOptions = {}) {
  p.rect(0, 0, 960, 540, "#35444c");
  citrusWall(p);
  floorTiles(p);
  const shadow = options.leafShadow ?? 0;
  const shade = `rgba(47, 64, 62, ${shadow * 0.53})`;
  const breeze = options.canopy ?? 0;
  for (const [x, y, angle] of [
    [68, 352, -22],
    [150, 365, 14],
    [878, 379, 153],
    [833, 499, -11],
  ]) {
    const branch = p.at(x + 5 * breeze, y, 1, angle + 2 * breeze);
    branch.path("M -52 -12 Q -15 -8 28 8", undefined, shade, 3);
    for (const [offset, tilt] of [
      [-30, -52],
      [-18, 28],
      [-2, -33],
      [14, 28],
    ]) {
      branch.at(offset, 0.2 * offset, 0.82, tilt + 5 * breeze).path("M 0 0 Q 16 -19 44 -12 Q 26 9 0 0 Z", shade);
    }
  }
  const roll = options.roll ?? ease(t, 0.21, 0.62);
  const rest = options.rest ?? ease(t, 0.66, 0.92);
  const [px, py, scale] = [592, 439, 1.71];
  const fruitX = options.fruitX ?? 830 - 115 * roll - 22 * rest;
  p.oval(472, 439, 247, 25, "#755e60");
  p.oval(fruitX + 4, 439, 33, 8, "#7e625d");
  const q = p.at(px, py, scale);
  restingBody(q, GINGER, roll, rest);
  const xx = 13 + 15 * roll + 7 * rest;
  const yy = -86 + 13 * roll + 19 * rest + 1.2 * (options.breathing ?? 0) * (1 - rest * 0.84);
  q.path(`M -24 -77 Q -12 -88 ${xx + 1} ${yy - 7} L ${xx + 13} ${yy + 12} Q 10 -49 -3 -36 Q -16 -46 -27 -58 Z`, GINGER[0]);
  q.path(
    `M ${xx - 12} ${yy + 13} Q ${xx + 8} ${yy + 27} ${xx + 16} ${yy + 12} Q ${xx + 15} ${yy + 24} ${xx - 1} ${yy + 35} L ${xx + 1} ${yy + 29} L ${xx - 14} ${yy + 38} Q ${xx - 6} ${yy + 22} ${xx - 12} ${yy + 13} Z`,
    GINGER[2],
  );
  head(q.at(xx, yy, 1.05, -8 + 18 * roll + 11 * rest), GINGER, 0, ease(rest, 0.42, 0.94));
  const r = 27;
  p.oval(fruitX, py - r, r, r, "#ce814b", "#9e6554", 2.7);
  p.path(`M ${fruitX - r + 6} ${py - r - 2} Q ${fruitX - r + 10} ${py - r - 17} ${fruitX - 5} ${py - r - 18}`, undefined, "#f5ba70", 3.5);
  const a = options.fruitAngle ?? 1.1 - roll * 3.4;
  p.oval(fruitX + r * 0.68 * Math.cos(a), py - r + r * 0.68 * Math.sin(a), 2.4, 2.7, "#8f6650");
  for (let j = 0; j < 14; j++) {
    const pore = a + j * 2.31;
    const rad = 5 + ((j * 3) % 18);
    p.oval(fruitX + rad * Math.cos(pore), py - r + rad * Math.sin(pore), 0.9, 0.9, "#dca15f");
  }
  for (const [x, y, a] of [
    [84, 397, -25],
    [843, 476, 165],
    [268, 494, 21],
  ] as const) {
    leaf(p, x, y, a, 0.62);
  }
}

export function basin(p: Ink, t: number, options: PaintingOptions = {}) {
  p.rect(0, 0, 960, 540, "#162839");
  p.path("M 0 0 L 960 0 L 960 131 Q 804 102 695 138 Q 525 181 397 150 Q 179 93 0 157 Z", "#1d3445");
  for (let x = -24; x < 981; x += 94) {
    p.path(`M ${x} 165 Q ${x - 8} 107 ${x + 11} 64 Q ${x + 20} 111 ${x + 12} 164`, undefined, "#2e4a51", 4);
    p.path(`M ${x + 4} 137 Q ${x - 10} 111 ${x - 20} 111 M ${x + 10} 109 Q ${x + 25} 87 ${x + 33} 83`, undefined, "#39534f", 3);
  }
  p.path("M 0 130 Q 197 100 368 132 Q 575 155 753 119 Q 865 98 960 118 L 960 255 L 0 274 Z", "#34484f");
  for (let j = 0; j < 4; j++) {
    const y = 155 + 24 * j;
    p.path(
      `M -4 ${y + 5} Q 195 ${y - 15} 374 ${y + 3} Q 553 ${y + 18} 724 ${y - 4} Q 852 ${y - 22} 964 ${y - 8}`,
      undefined,
      "#415755",
      2.4,
    );
  }
  p.rect(0, 244, 960, 296, "#293746");
  p.path(
    "M 167 306 Q 221 246 548 230 Q 814 214 926 269 Q 956 288 934 325 Q 895 431 809 468 Q 621 531 371 492 Q 260 472 205 424 Q 161 366 167 306 Z",
    "#434b60",
    "#71808a",
    4,
  );
  p.path("M 194 353 Q 387 446 717 407 Q 862 394 931 325 Q 894 424 807 465 Q 607 529 367 488 Q 259 467 214 425 Z", "#364054");
  p.path("M 242 407 Q 506 522 856 426", undefined, "#596778", 4);
  p.oval(551, 315, 396, 98, "#8d9999");
  p.oval(551, 315, 373, 82, "#172b41", "#536a76", 4);
  for (let j = 0; j < 15; j++) {
    const x = 305 + j * 37;
    const y = 320 + 23 * Math.sin(j * 1.7);
    p.line(
      [
        [x, y],
        [x + 19 + (j % 3) * 8, y - 1],
      ],
      "#355263",
      1.7,
    );
  }
  const lap = options.lap ?? ease(t, 0.26, 0.59) * (1 - ease(t, 0.66, 0.87));
  const wave = options.wave ?? ease(t, 0.32, 0.57) * (1 - ease(t, 0.67, 0.91));
  const moonlight = options.moonlight ?? 0.65;
  const moonColor = blend("#abae93", "#fff1bd", moonlight);
  const [mx, my] = [656, 310];
  if (wave < 0.015) {
    p.oval(mx, my, 38, 25, moonColor);
  } else {
    for (let j = -12; j < 13; j++) {
      const y = j * 2;
      let xx = 38 * Math.max(0, 1 - (y / 25) ** 2) ** 0.5;
      const shift = wave * (Math.sin(j * 0.95 - 1) * 15 + Math.sin(j * 0.41) * 7);
      xx *= 1 - 0.15 * wave * (0.5 + 0.5 * Math.sin(j * 1.7));
      p.line(
        [
          [mx - xx + shift, my + y],
          [mx + xx + shift, my + y],
        ],
        moonColor,
        2.2,
      );
    }
  }
  const ringInk = options.ringInk ?? wave;
  const ringReach = options.ringReach ?? wave;
  if (ringInk > 0.01) {
    for (let j = 0; j < 3; j++) {
      const side = Math.max(1, 10 + 158 * ringReach - j * 16);
      const deep = side * 0.23;
      const color = blend("#172b41", ["#b8c2b5", "#87a7a4", "#78979a"][j], ringInk * (0.56 + 0.4 * moonlight));
      p.path(
        `M ${524 - side} 305 Q 524 ${305 + deep * 1.75} ${524 + side} 305 Q ${524 + side * 0.8} ${305 - deep} ${524 + side * 0.36} ${305 - deep}`,
        undefined,
        color,
        2.6 + 0.4 * moonlight - j * 0.25,
      );
    }
  }
  p.path("M 0 260 Q 182 236 291 255 Q 361 263 425 278 Q 469 284 480 297 Q 468 313 409 324 Q 213 371 0 365 Z", "#758086", "#92a29e", 3);
  p.path("M 0 365 Q 210 373 409 325 Q 466 316 480 297 L 474 330 Q 454 346 415 354 Q 220 400 0 393 Z", "#475568");
  for (let j = 0; j < 5; j++) {
    const x = 20 + 63 * j;
    p.line(
      [
        [x, 339 - j * 4],
        [x + 40, 336 - j * 4],
      ],
      "#8f9997",
      2.3,
    );
  }
  const q = p.at(432, 300, 1.46);
  const settle = options.settle ?? ease(t, 0.72, 0.92);
  restingBody(
    q.warp((x, y) => [x, y + 29 * lap * ease(x, -84, -1) * ease(-y, 20, 87)]),
    BLUE,
    0.15,
    0.1,
  );
  const nx = 13 + 13 * lap + 2 * settle;
  const ny = -68 + 43 * lap + 5 * settle + 1.2 * (options.breathing ?? 0);
  q.path(
    `M -30 ${-77 + 13 * lap} Q -2 ${-89 + 35 * lap} ${nx - 2} ${ny - 4} Q ${nx + 9} ${ny - 4} ${nx + 14} ${ny + 14} Q 2 -31 -13 -24 Q -19 -46 -38 -51 Z`,
    BLUE[0],
  );
  q.path(
    `M ${nx - 2} ${ny + 8} L ${nx + 12} ${ny + 9} Q ${nx + 9} ${ny + 26} ${nx - 6} ${ny + 31} L ${nx - 4} ${ny + 23} L ${nx - 10} ${ny + 25} Z`,
    BLUE[2],
  );
  const muzzle = q.at(nx, ny, 1.02, 4 + 30 * lap + 5 * settle);
  head(muzzle, BLUE, lap * 0.9, Math.max(ease(lap, 0.45, 0.9), 0.76 * settle));
  const drop = options.drop ?? 0;
  if (drop > 0.015) {
    const [tipX, tipY] = muzzle.xy(26, 18);
    const fall = options.dropFall ?? 0;
    const dropY = tipY + 3 * drop + (305 - tipY) * fall;
    p.oval(tipX, dropY, 3.3 * drop, 5.1 * drop, blend("#a0bac3", "#fbefc6", moonlight));
  }
  p.path("M 780 509 Q 843 453 948 454 M 874 494 Q 912 471 956 477", undefined, "#445b62", 4);
}

export function paper(p: Ink, t: number, options: PaintingOptions = {}) {
  p.rect(0, 0, 960, 540, "#333948");
  p.rect(0, 0, 960, 376, "#374a52");
  p.rect(39, 29, 260, 206, "#9a9785");
  p.rect(48, 38, 242, 190, "#47606a");
  p.poly(
    [
      [52, 214],
      [52, 186],
      [127, 104],
      [148, 122],
      [217, 53],
      [285, 43],
      [285, 214],
    ],
    "#789598",
  );
  p.rect(150, 38, 6, 186, "#acb0a0");
  p.rect(50, 128, 238, 5, "#acb0a0");
  p.rect(31, 227, 279, 10, "#b4a991");
  p.path("M 0 326 L 960 290 L 960 540 L 0 540 Z", "#8a7065");
  const floorLight = options.floorLight ?? 0.45;
  const windowLight = `rgba(255, 213, 146, ${0.05 + 0.28 * floorLight})`;
  p.poly(
    [
      [0, 371],
      [128, 349],
      [324, 540],
      [163, 540],
    ],
    windowLight,
  );
  p.poly(
    [
      [146, 346],
      [232, 333],
      [456, 540],
      [346, 540],
    ],
    windowLight,
  );
  for (let j = 0; j < 5; j++) {
    const y = 394 + j * 37;
    p.path(`M 0 ${y} Q 495 ${y - 14} 966 ${y - 58}`, undefined, "#9b8170", 2);
  }
  for (let j = 0; j < 4; j++) {
    const y = 333 - j * 11;
    p.poly(
      [
        [0, y - 20],
        [135, y - 33],
        [239, y - 18],
        [108, y + 2],
        [0, y - 6],
      ],
      ["#ada491", "#8c9290", "#c2b799", "#a69c92"][j],
    );
    p.line(
      [
        [5, y - 7],
        [108, y],
        [235, y - 17],
      ],
      "#ddc9a4",
      2.2,
    );
  }
  for (const x of [776, 829, 879] as const) {
    p.path(`M ${x} 272 L ${x - 7} 174 Q ${x - 6} 161 ${x + 8} 163 L ${x + 24} 258 Z`, "#89938a", "#a6ab97", 2);
    p.oval(x, 164, 8, 3, "#525e61");
  }
  p.path("M 749 267 Q 812 252 915 247 L 927 274 L 764 288 Z", "#59696c");
  const lift = options.lift ?? ease(t, 0.24, 0.59);
  const rest = options.rest ?? ease(t, 0.67, 0.91);
  p.poly(
    [
      [197, 287],
      [619, 249],
      [772, 306],
      [343, 358],
    ],
    "#b78b70",
    "#755d5d",
    3,
  );
  p.poly(
    [
      [271, 294],
      [611, 264],
      [723, 306],
      [348, 341],
    ],
    "#514b4a",
  );
  p.path("M 620 253 L 713 188 L 834 231 L 770 306 Z", "#c09977", "#8b6b60", 3);
  p.path("M 626 251 L 713 193 L 826 231", undefined, "#dbc39a", 4);
  p.path("M 360 317 C 335 266 362 227 405 226 Q 443 220 493 250 L 526 327 Z", "#dbcba9", "#998776", 3);
  p.path("M 364 256 Q 386 224 414 229 Q 435 233 441 247 Q 426 258 412 268 Q 387 280 368 269 Z", "#686174");
  p.path("M 385 289 Q 399 272 431 267 Q 451 266 482 278 Q 457 304 444 317 L 375 319 Z", "#be855e");
  const cx = 472 + 29 * lift + 17 * rest;
  const cy = 294 - 56 * lift + 41 * rest + 1.8 * (options.breathing ?? 0);
  p.path(
    `M ${cx - 30} ${cy + 8} Q ${cx - 62} ${cy + 27} ${cx - 67} 324 L ${cx + 60} 335 Q ${cx + 56} ${cy + 48} ${cx + 35} ${cy + 9} Z`,
    "#ded0b1",
  );
  p.path(
    `M ${cx + 7} ${cy + 26} Q ${cx + 22} ${cy + 44} ${cx + 39} ${cy + 42} Q ${cx + 29} ${cy + 59} ${cx + 10} ${cy + 64} L ${cx + 15} ${cy + 54} L ${cx + 1} ${cy + 60} Z`,
    "#f1dfbc",
  );
  calicoFace(p.at(cx, cy, 1.2, -9 + 11 * lift - 5 * rest), ease(rest, 0.4, 0.92));
  const y = 238 - 83 * (options.flapLift ?? lift);
  p.path(`M 198 287 L 399 265 L 493 ${y} L 257 ${y + 23} Z`, "#c59b79", "#96775f", 3);
  p.path(`M 201 284 L 396 263 L 490 ${y - 1}`, undefined, "#ecd2a0", 4);
  p.line(
    [
      [254, y + 21],
      [485, y - 2],
    ],
    "#e5c699",
    3,
  );
  for (let j = 0; j < 6; j++) {
    const sx = 226 + j * 16;
    p.line(
      [
        [sx, 285 - j * 1.8],
        [sx + 62, y + 21 - j * 1.8],
      ],
      "#b08b70",
      1.5,
    );
  }
  p.poly(
    [
      [197, 287],
      [340, 348],
      [341, 489],
      [208, 415],
    ],
    "#ac806e",
    "#785e5c",
    3,
  );
  p.poly(
    [
      [340, 348],
      [772, 303],
      [754, 443],
      [341, 489],
    ],
    "#d5aa7e",
    "#8b6b60",
    4,
  );
  p.line(
    [
      [345, 352],
      [766, 308],
    ],
    "#efd5a7",
    5,
  );
  p.line(
    [
      [346, 359],
      [766, 314],
    ],
    "#af906f",
    2,
  );
  p.poly(
    [
      [548, 327],
      [577, 324],
      [571, 458],
      [542, 461],
    ],
    "#bc976e",
  );
  p.path("M 664 378 Q 686 374 705 375 Q 714 378 708 385 Q 690 390 667 391 Q 661 388 664 378 Z", "#76645e");
  p.path("M 349 478 Q 532 464 751 433", undefined, "#c79974", 3);
  for (let j = 0; j < 6; j++) {
    const xx = 373 + j * 18;
    p.line(
      [
        [xx, 477 - j * 2],
        [xx + 3, 469 - j * 2],
      ],
      "#ad8a71",
      2,
    );
  }
}
