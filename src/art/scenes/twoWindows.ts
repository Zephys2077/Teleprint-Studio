import { TAU, hash, type Scene } from "../grid";
import { FigurePress } from "./figurePress";
import { narrowFrame, panel, transition } from "./gardenPress";

function ridge(
  p: FigurePress,
  x: number,
  y: number,
  r: number,
  pigment: number,
) {
  p.polygon(
    [
      [x - r, y],
      [x, y - r * 0.73],
      [x + r, y],
      [x + r, y + r],
      [x - r, y + r],
    ],
    pigment,
    "wood",
    0.42,
  );
  p.stroke(
    [
      [x - r, y],
      [x, y - r * 0.73],
      [x + r, y],
    ],
    p.ink(1, 0.67),
  );
}

export function setCasements(
  p: FigurePress,
  left: FigurePress,
  right: FigurePress,
  seconds: number,
) {
  const warmth = 0.81 + (0.56 * p.scene.value.lamplight) / 100;
  const glow = warmth * (0.99 + 0.02 * Math.cos((seconds * TAU) / 4));
  panel(left, 44, 36, 449, 441, p.ink(1, 0.75));
  panel(left, 62, 52, 411, 398, p.blend(0, 1, 0.71, 1.03), "skin", 0.64);
  left.oval(146, 125, 41, 41, p.ink(4, 0.91), "glaze", 0.85);
  left.oval(160, 114, 39, 38, p.blend(0, 1, 0.64, 0.87), "glaze", 0.55);
  left.path(
    "M 62 353 L 139 278 L 165 303 L 205 245 L 241 299 L 294 199 L 357 278 L 416 223 L 473 250 L 473 451 L 62 451 Z",
    p.ink(1, 0.65),
    "linen",
    0.49,
  );
  for (let i = 0; i < 5; i++) {
    const x = 110 + 74 * i;
    ridge(left, x, 339 + 13 * Math.sin(i * 4), 47, p.ink(0, 0.61));
    for (let j = 0; j < 2; j++)
      panel(left, x - 15 + j * 22, 355 + 11 * (i % 2), 6.5, 13, p.ink(3, 0.84));
  }
  panel(left, 62, 411, 410, 42, p.ink(0, 0.51));
  for (let j = 0; j < 13; j++) {
    const x = 85 + 360 * hash(j, 31),
      y = 62 + 122 * hash(j, 32);
    left.fleck(
      x,
      y,
      j % 4 === 0 ? "+" : ".",
      p.ink(4, 0.65 + 0.23 * Math.sin((seconds * TAU) / 5 + j)),
    );
  }
  panel(right, 499, 36, 462, 441, p.blend(2, 3, 0.28));
  panel(right, 518, 52, 424, 399, p.ink(3, 0.99 * glow), "skin", 0.67);
  for (let x = 534; x < 931; x += 46) {
    right.stroke(
      [
        [x, 59],
        [x, 449],
      ],
      p.blend(2, 3, 0.4, 0.65),
    );
    for (let y = 83; y < 434; y += 64)
      right.fleck(x + 14, y, "'", p.ink(4, 0.69 * glow));
  }
  panel(right, 761, 122, 134, 118, p.ink(2, 0.74));
  panel(right, 769, 130, 117, 102, p.ink(4, 0.88 * glow));
  panel(right, 776, 137, 103, 86, p.ink(0, 0.83));
  right.path(
    "M 776 203 L 805 172 L 835 199 L 853 180 L 879 197 L 879 223 L 776 223 Z",
    p.ink(2, 0.9),
    "linen",
  );
  right.fleck(850, 156, "o", p.ink(4));
  right.oval(745, 447, 90, 16, p.ink(2, 0.8), "linen");
  right.trace("M 663 446 Q 737 422 826 446", p.blend(1, 4, 0.55));
  for (const [frame, x1, x2] of [
    [left, 65, 473],
    [right, 519, 939],
  ] as const) {
    for (const x of [x1, x2])
      frame.stroke(
        [
          [x, 47],
          [x, 454],
        ],
        p.ink(4, 0.73),
      );
    frame.stroke(
      [
        [x1, 55],
        [x2, 55],
      ],
      p.ink(4, 0.63),
    );
  }
}

export function joinSills(
  p: FigurePress,
  left: FigurePress,
  right: FigurePress,
) {
  for (const [frame, a, b, warm] of [
    [left, 39, 500, false],
    [right, 500, 963, true],
  ] as const) {
    frame.polygon(
      [
        [a, 448],
        [b, 448],
        [b + 4, 461],
        [a - 12, 461],
      ],
      warm ? p.ink(3) : p.ink(1),
      "wood",
      0.68,
    );
    panel(frame, a, 461, b - a, 15, p.ink(2, 0.76), "wood");
    frame.stroke(
      [
        [a - 8, 450],
        [b, 450],
      ],
      warm ? p.ink(4, 1.07) : p.blend(1, 4, 0.53),
    );
    for (let x = a + 12; x < b - 12; x += 58)
      frame.stroke(
        [
          [x, 471],
          [x + 27, 471],
        ],
        p.ink(2, 1.14),
      );
  }
}

function visitor(
  p: FigurePress,
  x: number,
  ground: number,
  t: number,
  walk: number,
  curl: number,
  touch: number,
  distance: number,
) {
  const stride = distance / 83;
  const gait = Math.min(1, walk * 4);
  const bob = (1 - Math.cos(stride * TAU * 2)) * 1.55 * gait;
  const b = p.pose(x, ground - bob);
  const dark = p.blend(0, 2, 0.25, 0.23),
    fur = p.blend(0, 2, 0.18, 0.31);
  const outline = p.blend(0, 1, 0.46, 0.93);
  const spine = b.pose(
    0,
    31 * curl,
    -0.055 * curl,
    0,
    -70,
    1 - 0.24 * curl,
    1 - 0.17 * curl,
  );
  const tail = spine.pose(
    0,
    0,
    0.09 * Math.sin((t * TAU) / 5) + 0.78 * curl,
    -65,
    -67,
    1 - 0.1 * curl,
    1 - 0.16 * curl,
  );
  const plume =
    "M -49 -67 C -74 -60 -101 -77 -102 -108 C -103 -143 -106 -163 -123 -163 C -136 -164 -143 -147 -139 -136 Q -152 -143 -148 -162 C -135 -191 -102 -188 -92 -161 C -79 -133 -89 -115 -81 -96 Q -72 -79 -47 -86 Z";
  tail.path(plume, fur, "fur", 0.58);
  tail.trace(
    "M -139 -137 Q -152 -156 -139 -169 Q -122 -188 -104 -172 Q -88 -156 -89 -130",
    outline,
  );
  for (const [hip, phase, far] of [
    [-37, 0.53, true],
    [37, 0.35, true],
    [-40, 0.03, false],
    [44, 0.85, false],
  ] as const) {
    const step = stride + phase - Math.floor(stride + phase);
    const support = 0.59;
    const swing = Math.max(0, (step - support) / (1 - support));
    const advance =
      support * swing * swing * (3 - 2 * swing) -
      (1 - support) * swing * (1 - swing) * (1 - 2 * swing);
    const planted = 83 * (support / 2 - Math.min(step, support));
    const lean = (planted + 83 * advance) * gait - 9 * curl;
    const lift = 14 * Math.sin(Math.PI * swing) ** 2 * gait;
    const active = !far && hip > 0;
    const reach = active ? touch : 0;
    const rear = hip < 0;
    const [root, top] = b.local(...spine.point(hip, rear ? -65 : -72));
    const toe = hip + lean + reach * 61;
    const foot = bob - lift - reach * 48;
    const knee = root + (rear ? 13 : -9) + lean * 0.2;
    const joint = root + (rear ? -14 : 1) + lean * 0.6 + reach * 28;
    const kneeY = top + (rear ? 17 : 16);
    const jointY = top + 0.67 * (foot - top) - (rear ? 3 : 1);
    const limb = far ? dark : fur;
    b.polygon(
      [
        [root - 9, top],
        [root + 9, top],
        [knee + 7, kneeY],
        [joint + 4, jointY],
        [toe + 6, foot - 5],
        [toe + 14, foot - 3],
        [toe + 14, foot + 1],
        [toe - 4, foot + 1],
        [joint - 4, jointY + 1],
        [knee - 6, kneeY + 4],
      ],
      limb,
      "fur",
      0.63,
    );
    b.stroke(
      [
        [joint - 3, jointY + 1],
        [toe - 5, foot],
        [toe + 12, foot + 1],
      ],
      reach > 0.35 ? p.ink(4, 0.96) : outline,
    );
  }
  const coat =
    "M -70 -62 C -73 -90 -57 -106 -36 -108 C -9 -113 14 -101 37 -108 Q 52 -117 58 -139 L 83 -115 Q 77 -90 65 -69 Q 54 -48 28 -50 Q -13 -55 -43 -44 Q -62 -35 -70 -62 Z";
  spine.path(coat, fur, "fur", 0.62);
  spine.trace(
    "M -69 -73 Q -64 -110 -35 -108 Q 3 -111 19 -105 Q 44 -102 60 -134",
    outline,
  );
  const head = spine.pose(0, 5 * curl, 0.5 * curl - 0.09 * touch, 60, -114);
  const face =
    "M 47 -115 L 56 -149 L 68 -138 L 84 -157 L 88 -134 Q 101 -129 104 -118 L 117 -112 L 111 -106 Q 104 -102 96 -102 Q 82 -91 69 -94 Q 55 -96 47 -115 Z";
  head.path(face, fur, "fur", 0.69);
  head.trace(
    "M 47 -115 L 56 -149 L 68 -138 L 84 -157 L 88 -134 Q 102 -130 104 -118 L 117 -112",
    p.blend(1, 4, 0.32, 0.96),
  );
  head.path("M 73 -138 L 82 -150 L 83 -139 Z", p.ink(1, 0.87), "skin");
  head.fleck(96, -121, curl > 0.74 ? "-" : "*", p.ink(4, 1.14));
  head.fleck(114, -111, ".", p.ink(3));
  head.trace(
    "M 100 -107 L 124 -109 M 100 -105 L 125 -101",
    p.blend(2, 4, 0.35, 0.88),
  );
  head.trace("M 54 -105 Q 65 -92 84 -96", p.ink(3, 0.92));
}

export function crossThreshold(
  p: FigurePress,
  home: FigurePress,
  t: number,
  compact: number,
) {
  const first = transition(2, 8.1, t),
    contact = transition(8.1, 9, t) * (1 - transition(9.7, 10.7, t));
  const crossing = transition(9.6, 13.1, t);
  const fold = transition(12.3, 14.6, t);
  const wide = 1.52 - 0.23 * compact;
  const horizontal = -186 * (1 - first) + 196 * crossing;
  const cat = p.pose(horizontal, 0, 0, 500, 447, wide, wide);
  visitor(
    cat,
    470,
    449,
    t,
    Math.sin(Math.PI * first) + Math.sin(Math.PI * crossing),
    fold,
    contact,
    (horizontal + 186) / wide,
  );
  const hand = home.pose(
    -14 - (14 + 20 * compact) * contact,
    82 + 8 * compact,
    0,
    760,
    307,
    0.91,
    0.91,
  );
  hand.path(
    "M 962 285 L 859 292 L 819 327 L 863 360 L 967 336 Z",
    p.blend(2, 0, 0.5),
    "linen",
    0.67,
  );
  hand.trace("M 856 297 L 829 330 L 860 353", p.blend(4, 0, 0.58));
  hand.path(
    "M 850 301 C 821 306 815 302 791 292 Q 759 280 745 290 Q 755 302 778 308 C 754 322 735 314 712 308 C 688 301 667 295 650 300 Q 647 308 679 325 C 718 344 751 352 782 347 Q 819 347 849 330 Z",
    p.blend(3, 4, 0.54),
    "skin",
    0.78,
  );
  hand.trace(
    "M 651 300 Q 674 299 713 310 M 744 290 Q 758 288 778 297 M 806 315 L 800 326 M 819 314 L 815 324",
    p.ink(2, 0.85),
  );
}

function drawCurtain(p: FigurePress, a: number, b: number, closed: number) {
  if (closed <= 0) return;
  const width = (b - a) * closed;
  p.polygon(
    [
      [a, 53],
      [b, 53],
      [b, 53 + 397 * closed],
      [a, 53 + 397 * closed],
    ],
    p.blend(0, 1, 0.36, 0.67),
    "cloth",
  );
  for (let i = 1; i < 9; i++) {
    const x = a + ((b - a) * i) / 9;
    p.stroke(
      [
        [x, 54],
        [x + 3, 53 + 0.49 * width],
        [x, 53 + 397 * closed],
      ],
      p.ink(1, 0.71),
    );
  }
  p.stroke(
    [
      [a, 53 + 397 * closed],
      [b, 53 + 397 * closed],
    ],
    p.ink(3, 0.91),
  );
}

export function renderTwoWindows(s: Scene) {
  const n = narrowFrame(s),
    t = s.time % 20;
  const p = FigurePress.frame(s, 1000 - 297 * n, 505, 502, 255 - 59 * n);
  const together = transition(1.1, 7.4, t) * (1 - transition(13.6, 16.9, t));
  const distance = 12 + 0.54 * s.value.sillDistance;
  const gap = (1 - together) * distance;
  const junction = (s.value.sillDistance - 59) * 0.28 * together;
  const interior = p.pose(0, 0, 0, 500, 449, 1, 1 + 0.65 * n);
  const left = interior.pose(junction - gap, (1 - together) * 15),
    right = interior.pose(junction + gap, -(1 - together) * 11);
  const { left: l, right: r, top, bottom } = p.bounds();
  for (let y = Math.floor(top / 74) * 74; y < bottom; y += 74) {
    const edge = p.ink(0, 0.46);
    p.stroke(
      [
        [l, y],
        [r, y],
      ],
      edge,
    );
    for (
      let x = Math.floor(l / 160) * 160 + (Math.abs(y / 74) % 2) * 80;
      x < r;
      x += 160
    )
      p.stroke(
        [
          [x, y + 2],
          [x - 2, y + 70],
        ],
        edge,
      );
  }
  for (const y of [13 - 255 * n, 491, 506])
    p.stroke(
      [
        [l, y],
        [r, y],
      ],
      p.blend(0, 1, 0.32, 0.67),
    );
  for (let x = 37; x < 974; x += 67) {
    p.stroke(
      [
        [x, 491],
        [x + 6, 504],
        [x + 24, 504],
        [x + 31, 491],
      ],
      p.blend(0, 1, 0.52, 0.73),
    );
  }
  const cornice = interior.pose(0, -1);
  panel(cornice, 26, 1, 949, 33, p.blend(0, 2, 0.56, 0.62), "wood", 0.55);
  for (let x = 35; x < 961; x += 36)
    cornice.oval(x, 21, 5, 6, p.ink(2, 0.78), "wood", 0.66);
  if (n > 0.08) {
    // The long backing below the sill is worked in the same diamond pattern as the pelmet.
    const drop = p.pose(0, 0, 0, 500, 510, 1, n);
    panel(drop, 49, 510, 906, 197, p.blend(0, 1, 0.41, 0.54), "cloth", 0.54);
    for (let x = 63; x < 936; x += 63) {
      drop.stroke(
        [
          [x, 547],
          [x + 24, 524],
          [x + 49, 547],
          [x + 24, 572],
          [x, 547],
        ],
        p.blend(1, 3, 0.2, 0.69),
      );
      drop.fleck(x + 24, 547, "+", p.ink(2, 0.85));
    }
    drop.stroke(
      [
        [49, 693],
        [955, 693],
      ],
      p.blend(1, 3, 0.35, 0.72),
    );
  }
  setCasements(p, interior, interior, t);
  const centre = 500 + junction;
  if (gap > 2) {
    panel(
      interior,
      centre - gap,
      41,
      gap * 2,
      406,
      p.blend(0, 2, 0.53, 0.44),
      "wood",
      0.5,
    );
  }
  for (const sign of [-1, 1])
    interior.stroke(
      [
        [centre + sign * (gap + 2), 46],
        [centre + sign * (gap + 2), 447],
      ],
      p.ink(sign === 1 ? 3 : 1, 0.86),
    );
  joinSills(p, left, right);
  crossThreshold(
    p.pose(junction),
    p.pose(junction + 0.32 * gap, -(1 - together) * 5),
    t,
    n,
  );
  const closed = 1 - transition(0.75, 3.7, t) + transition(16.1, 18.5, t);
  drawCurtain(interior, 61, 474, closed);
  drawCurtain(interior, 518, 940, closed);
}
