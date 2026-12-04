import type { Ink } from "./ink";
import { blend, ease, type PaintingOptions, type Point } from "./palette";
import { bendJoint } from "../../scenes/limbPose";

function face(
  p: Ink,
  skin: string,
  shadow: string,
  hair: string,
  highlight: string,
  style: string = "wave",
  eyes: number = 1,
  smile: number = 0,
  grey: boolean = false,
) {
  const short = style === "short";
  const nose = short ? (grey ? 62 : 61) : style === "bob" ? 55 : 57;
  const chin = short ? 46 : 35;
  const expression = Math.min(1,Math.max(0,smile/2.4));
  p.path(
    `M -40 35 Q -65 0 -43 -38 Q -24 -68 13 -55 Q 44 -53 48 -23 Q 46 -13 48 -4 Q 51 7 ${nose-2} 15 Q ${nose+3} 20 ${nose-2} 22 Q 52 23 50 24 L 49 27 Q 51 28 53 30 L 50 33 Q 52 37 ${short?52:48} 40 Q ${short?53:45} 49 ${chin} 50 Q 33 54 20 51 L 16 81 L -28 85 L -23 53 Z`,
    skin,
  );
  p.path(`M -28 24 Q -13 36 4 39 Q 24 51 ${chin} 46 Q 32 57 17 58 L 15 76 L -18 70 L -23 52 Z`, shadow);
  if (short) {
    p.path(`M -18 18 Q -17 34 3 41 Q 22 50 ${chin} 46 Q 39 54 22 52 Q 2 48 -10 41 Q -18 31 -18 18 Z`, blend(skin,hair,grey?.28:.19));
  }
  if (style === "wave") {
    p.path(
      "M -23 60 Q -49 74 -63 49 Q -81 35 -69 16 Q -88 3 -70 -21 Q -74 -46 -51 -59 Q -32 -82 -13 -66 Q 14 -74 31 -61 Q 52 -58 51 -39 Q 59 -22 46 -16 Q 44 -33 29 -39 Q 21 -28 4 -24 Q -4 -22 -7 -6 L -13 11 Q -13 19 -10 30 Q -27 39 -23 60 Z",
      hair,
    );
    p.path(
      "M -57 24 Q -77 1 -57 -16 Q -64 -37 -41 -46 M -52 -45 Q -27 -68 -6 -58 M -42 38 Q -54 22 -43 9",
      undefined,
      highlight,
      3,
    );
  } else {
    if (style === "bob") {
      p.path(
        "M -36 57 Q -75 45 -64 21 Q -74 -17 -45 -47 Q -26 -72 11 -59 Q 32 -62 48 -38 Q 57 -26 51 -14 Q 37 -23 36 -42 Q 24 -25 6 -20 Q -2 -17 -7 -6 Q -10 20 -1 40 Q -15 50 -32 36 L -28 53 Z",
        hair,
      );
      p.path("M -58 18 Q -59 -29 -26 -47 Q -7 -58 10 -53 M -51 35 Q -49 -5 -26 -26", undefined, highlight, 3);
    } else {
      if (style === "short") {
        p.path(
          "M -46 40 Q -54 16 -53 -7 Q -65 -23 -50 -40 Q -46 -65 -22 -62 Q -6 -77 15 -64 Q 39 -68 52 -46 L 60 -48 Q 65 -25 45 -23 Q 28 -26 20 -39 Q 15 -29 -2 -23 Q -12 -21 -12 -5 L -19 3 L -23 19 L -30 18 Z",
          hair,
        );
        p.path("M -31 -45 Q -13 -65 3 -56 M -5 -46 Q 11 -63 28 -49 M 10 -40 Q 25 -51 40 -38", undefined, highlight, 3);
      } else {
        p.oval(-44, 0, 27, 28, hair);
        p.path(
          "M -48 26 Q -66 -9 -45 -40 Q -25 -65 4 -61 Q 36 -64 49 -40 Q 53 -28 47 -18 Q 41 -36 24 -43 Q 12 -33 -6 -29 Q -24 -21 -24 4 L -26 31 Z",
          hair,
        );
        p.path("M -49 12 Q -56 -21 -32 -40 Q -8 -58 14 -51 M -49 0 Q -45 -29 -22 -37", undefined, highlight, 3);
      }
    }
  }
  p.path("M -19 1 Q -28 -10 -33 1 Q -38 14 -23 20 Q -16 18 -18 9", skin);
  p.path("M -29 4 Q -32 10 -25 13", undefined, shadow, 2.5);
  p.path(short?"M 14 -7 Q 26 -16 40 -8 L 38 -5 Q 26 -11 14 -4 Z":"M 17 -7 Q 26 -16 40 -8 Q 28 -12 17 -4 Z",hair);
  if (eyes > 0.5) {
    p.path("M 19 3 Q 28 -3 39 1 Q 32 11 21 7 Z", "#edc6b4");
    p.oval(32, 3, 3.6, 3.9, "#302c3a");
    p.oval(33,1.3,1.1,1.1,"#efd6b5");
    p.path("M 18 4 Q 27 -2 39 1", undefined, hair, 3.1);
  } else {
    p.path("M 17 3 Q 28 11 40 3", undefined, hair, 3.5);
  }
  p.path("M 36 19 Q 42 23 47 20", undefined, shadow, 1.8);
  p.path(`M 32 ${31 - expression * 3.5} Q 41 ${35 + expression} 50 31`, undefined, blend(shadow,"#823e50",.48), 2.6);
  p.path("M 44 36 Q 47 36.5 49 35",undefined,blend(skin,"#efc4ad",.52),1.8);
  if (!short) p.oval(-23, 23, 3, 4, "#f9ca8d");
  if (grey) {
    p.path("M 14 10 Q 16 13 20 14 M 26 24 Q 30 26 31 30", undefined, shadow, 1.8);
  }
}

function between(a: Point, b: Point, t: number) {
  return [a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t] as const;
}

function sleeveLine(p: Ink, a: Point, b: Point, c: Point, wa: number, wb: number, wc: number, col: string, edge?: string) {
  let [nx, ny] = [b[1] - a[1], a[0] - b[0]];
  let l = Math.max(1, Math.hypot(nx, ny));
  nx /= l;
  ny /= l;
  let [mx, my] = [c[1] - b[1], b[0] - c[0]];
  l = Math.max(1, Math.hypot(mx, my));
  mx /= l;
  my /= l;
  let [ex, ey] = [nx + mx, ny + my];
  l = Math.max(0.3, Math.hypot(ex, ey));
  ex /= l;
  ey /= l;
  const pts = [
    [a[0] + nx * wa, a[1] + ny * wa],
    [b[0] + ex * wb, b[1] + ey * wb],
    [c[0] + mx * wc, c[1] + my * wc],
    [c[0] - mx * wc, c[1] - my * wc],
    [b[0] - ex * wb, b[1] - ey * wb],
    [a[0] - nx * wa, a[1] - ny * wa],
  ] as const;
  p.poly(pts, col);
  p.oval(...b, wb * 0.86, wb * 0.86, col);
  if (edge) {
    p.line(pts.slice(0, 3), edge, 2);
  }
}

type Grip = "rest" | "pinch" | "palm";

// Each outline runs from the wrist, around the thumb and four fingertips,
// then back across the heel. Corresponding knuckles keep contact continuous.
const hands: Record<Grip, readonly Point[]> = {
  rest: [[-4,-8],[8,-8],[14,-12],[25,-14],[35,-18],[39,-16],[36,-12],[29,-8],[40,-11],[51,-12],[55,-10],[52,-7],[39,-5],[55,-6],[59,-4],[57,-1],[41,1],[51,1],[55,3],[52,6],[37,7],[45,7],[47,9],[40,12],[29,12],[16,13],[6,9],[-4,7]],
  pinch: [[-4,-8],[7,-10],[20,-10],[31,-17],[44,-18],[55,-12],[57,-8],[53,-7],[42,-12],[36,-12],[31,-7],[36,-2],[44,0],[51,-4],[57,-4],[58,-1],[52,4],[45,8],[37,10],[30,6],[33,10],[37,11],[36,14],[29,14],[23,10],[15,13],[6,10],[-4,7]],
  palm: [[-4,-8],[9,-9],[16,-11],[23,-18],[29,-27],[33,-28],[34,-24],[29,-13],[39,-13],[51,-19],[55,-18],[54,-15],[43,-7],[55,-12],[59,-11],[57,-7],[44,-1],[53,-4],[56,-2],[54,1],[41,6],[48,5],[50,7],[44,10],[32,13],[17,12],[7,9],[-4,7]],
};

function hand(p: Ink, wrist: Point, tip: Point, skin: string, shadow: string, shape: Grip = "rest", ring = false, target: Grip = shape, amount = 0) {
  const dx = tip[0] - wrist[0], dy = tip[1] - wrist[1];
  const q = p.at(...wrist,Math.max(.12,Math.hypot(dx,dy)/57),Math.atan2(dy,dx)*180/Math.PI);
  const contour = hands[shape].map((point,i)=>between(point,hands[target][i],amount));
  let [x,y] = between(contour[contour.length-1],contour[0],.5);
  let outline = 'M '+x+' '+y;
  for(let i=0;i<contour.length;i++) {
    const current=contour[i];
    [x,y]=between(current,contour[(i+1)%contour.length],.5);
    outline += ' Q '+current[0]+' '+current[1]+' '+x+' '+y;
  }
  q.path(outline+' Z',skin);
  const crease=between(contour[7],contour[12],.42);
  q.path('M 13 -5 Q 20 -1 '+crease[0]+' '+crease[1],undefined,blend(skin,shadow,.67),1.5);
  q.line([between(contour[16],contour[20],.48),contour[20]],blend(skin,shadow,.65),1.3);
  if(ring)q.line([[31,3],[33,7]],"#ffda93",2.5);
}

const recordGrooves = [142, 137, 125, 119, 112, 103, 99, 92, 81, 74, 68, 61, 55].flatMap((radius, j) =>
  [
    [0.12 * Math.PI + 0.014 * j, Math.PI * 0.82],
    [Math.PI * 1.08, Math.PI * 1.72],
  ].map(([a, b]) => ({
    ink: ["#515061", "#716572", "#4b4d5c"][j % 3],
    points: Array.from({ length: 25 }, (_, i) => {
      const angle = a + ((b - a) * i) / 24;
      return [radius * Math.cos(angle), (radius * Math.sin(angle)) / 149] as const;
    }),
  })),
);

function record(p: Ink, x: number, y: number, opening: number, turn: number, labelAngle: number) {
  const ang = -20 * opening;
  const q = p.at(x, y, 1, ang);
  const face = (32 + 55 * opening) * Math.cos(Math.PI * turn);
  const ry = Math.max(1.8, Math.abs(face));
  q.oval(0, 0, 149, ry, "#202832", "#c0a8a7", 3);
  for (const { ink, points } of recordGrooves) {
    q.line(
      points.map(([px, py]) => [px, py * face]),
      ink,
      1.9,
    );
  }
  q.oval(0, 0, 45, ry * 0.31, face > 0 ? "#e9a277" : "#f3bb7c", "#ffe0a6", 2.5);
  const labelPoint = (radius: number, offset: number) =>
    [radius * Math.cos(labelAngle + offset), ((face * radius) / 149) * Math.sin(labelAngle + offset)] as const;
  q.poly(
    [labelPoint(16, -0.52), labelPoint(40, -0.49), labelPoint(42, -0.02), labelPoint(38, 0.45), labelPoint(16, 0.39)],
    "#744b5c",
  );
  q.line([labelPoint(25, 2), labelPoint(30, 2.55), labelPoint(31, 2.86)], "#fadd9f", 3);
  if (face < 0) {
    q.line([labelPoint(22, 1.2), labelPoint(37, 1.2)], "#825366", 4);
    q.line([labelPoint(22, 1.43), labelPoint(37, 1.43)], "#825366", 3);
  }
  q.oval(0, 0, 16, ry * 0.105, "#de9572", "#a97269", 2);
  q.oval(0, 0, 4, Math.min(3, ry * 0.08), "#3a3040");
  return [q.xy(115, -face * 0.64), q.xy(-133, face * 0.36)] as const;
}

export function side(p: Ink, t: number, options: PaintingOptions = {}) {
  p.rect(0, 0, 960, 540, "#332b3c");
  for (const [row, [y, height]] of (
    [
      [12, 79],
      [110, 67],
      [195, 50],
    ] as const
  ).entries()) {
    p.rect(0, y - 5, 960, height + 9, "#484251");
    for (let j = 0; j < 29; j++) {
      const x = j * 35 - 8;
      const h = height - ((13 * j) % 23);
      const col = ["#67767e", "#a97785", "#8b8394", "#b8997d", "#5c8586"][(j + row) % 5];
      p.poly(
        [
          [x, y + height],
          [x + 5, y + height - h],
          [x + 29, y + height - h - 2],
          [x + 25, y + height],
        ],
        col,
      );
      p.line(
        [
          [x + 6, y + height - h + 5],
          [x + 3, y + height],
        ],
        "#b3a598",
        2,
      );
      if (j % 3 === 0) {
        p.line(
          [
            [x + 12, y + height - h + 9],
            [x + 23, y + height - h + 8],
          ],
          "#dfb9a0",
          3,
        );
      }
    }
    p.rect(0, y + height, 960, 8, "#b09579");
    p.rect(0, y + height + 8, 960, 6, "#51414d");
  }
  for (const x of [35, 438, 899] as const) {
    p.rect(x, 0, 7, 250, "#5f4c58");
  }
  p.rect(0, 251, 960, 289, "#55444d");
  for (let i = 0; i < 15; i++) {
    const x = i * 83;
    p.line(
      [
        [x, 255],
        [x - 42, 540],
      ],
      "#68525a",
      2,
    );
  }
  const flip = ease(t, 0.37, 0.63) * (1 - ease(t, 0.67, 0.85));
  const stay = ease(t, 0.64, 0.89);
  const man = p.at(245, 132, 1.07, 5 * flip);
  man.path("M -34 52 L 11 48 Q 54 46 73 83 L 82 134 L 61 193 L -103 193 Q -105 121 -74 77 Z", "#578682");
  man.path("M -32 55 L -9 63 L 14 52 L 34 59 L 13 84 L -1 77 L -16 87 Z", "#afbfac");
  man.path("M -4 80 L -3 181 M -73 83 Q -62 121 -68 157", undefined, "#3b6265", 3);
  face(man, "#b7836b", "#97665e", "#342d3b", "#77595e", "short", 1, 0.55 + 0.75 * stay);
  const lady = p.at(660 - 10 * stay, 141, 1.05, 4 - 8 * stay, -1);
  lady.path("M -37 52 L 12 49 Q 53 50 68 79 Q 81 123 75 179 L -93 186 Q -100 105 -65 74 Z", "#b87482");
  lady.path("M -28 55 Q -1 81 20 53 L 32 61 Q 5 104 -36 75 Z", "#d5a994");
  lady.path("M -62 83 Q -67 115 -57 138 M 39 80 L 51 110", undefined, "#995e75", 3);
  face(lady, "#e2ad94", "#b77c76", "#4f3747", "#9d7079", "bob", 1, 1 + stay);
  for (const q of [lady, man] as const) {
    q.oval(-24, 4, 11, 13, "#2e3440", "#95b1a6", 2.8);
    q.path("M -24 17 Q -26 64 -9 82 Q 9 111 1 148", undefined, "#35323d", 2.7);
  }
  p.poly(
    [
      [0, 326],
      [609, 301],
      [694, 540],
      [0, 540],
    ],
    "#8b6665",
  );
  p.line(
    [
      [0, 326],
      [609, 301],
      [694, 540],
    ],
    "#d5a388",
    5,
  );
  for (let j = 0; j < 5; j++) {
    p.line(
      [
        [0, 353 + j * 42],
        [634 + j * 12, 330 + j * 42],
      ],
      "#9e7870",
      2,
    );
  }
  p.poly(
    [
      [485, 327],
      [592, 323],
      [630, 369],
      [519, 382],
    ],
    "#bca188",
    "#dbc1a0",
    3,
  );
  p.poly(
    [
      [502, 329],
      [526, 327],
      [614, 364],
      [592, 368],
    ],
    "#ae697f",
  );
  p.poly(
    [
      [36, 365],
      [424, 341],
      [507, 468],
      [52, 502],
    ],
    "#a68a7c",
    "#554851",
    4,
  );
  p.poly(
    [
      [48, 368],
      [420, 350],
      [490, 462],
      [63, 487],
    ],
    "#7f8e8e",
  );
  p.oval(264, 422, 159, 38, "#565665", blend("#a29394", "#e9c9a6", options.shopLight ?? 0.5), 5);
  const [rx, ry] = [264 + 46 * flip, 417 - 97 * flip];
  const turn = ease(t, 0.5, 0.635);
  const frontAngle = options.labelAngle ?? t * Math.PI * 2;
  const labelAngle = turn < .5 ? frontAngle : (options.reverseLabelAngle ?? frontAngle);
  const [target, other] = record(p, rx, ry, flip, turn, labelAngle);
  const needle = p.at(424, 373, 1, -71 * (options.needleLift ?? flip));
  needle.line(
    [
      [0, 0],
      [25, 3],
      [23, 19],
      [-34, 29],
    ],
    "#dfc39d",
    6,
  );
  needle.oval(-38, 30, 9, 5, "#4e4350");
  const grip = ease(t, 0.28, 0.42) * (1 - ease(t, 0.77, 0.86));
  for (const [a, b, c] of [
    [[303, 218], [335 + 6 * flip, 305 - 33 * flip], between([370, 337], target, grip)],
    [[184, 225], [155 - 4 * flip, 317 - 18 * flip], between([118, 333], other, grip)],
  ] as const) {
    const wrist = between(b, c, 0.68);
    sleeveLine(p, a, between(a, b, 0.74), b, 18, 15, 13, "#64918a", "#436b6b");
    sleeveLine(p, b, between(b, wrist, 0.62), wrist, 12, 10, 7, "#bb8a72");
    hand(p, wrist, c, "#c7977c", "#946d65", "pinch");
  }
  for (const x of [760, 856] as const) {
    p.line(
      [
        [806, 360],
        [x, 500],
      ],
      "#c1a28a",
      8,
    );
  }
  p.line(
    [
      [755, 440],
      [861, 440],
    ],
    "#a48d81",
    5,
  );
  p.oval(808, 359, 72, 15, "#715a5a", "#ca9c85", 4);
  const coat = p.at(817, 210 + 146 * stay, 1, 11 - 14 * stay);
  coat.path(
    "M -17 -6 Q -31 -1 -35 15 L -57 64 L -42 77 L -35 129 Q -14 138 49 126 L 38 66 L 54 67 L 53 52 L 35 4 L 13 -5 L 1 1 Z",
    "#b17e5f",
    "#835c59",
    3,
  );
  coat.path("M -16 -4 L -2 29 L 14 -3 M -1 29 L 7 115 M 25 64 L 43 60 M -27 63 Q -13 86 -18 109", undefined, "#d7a37c", 3);
  const coatTop = coat.xy(1, 0);
  const release = ease(t, 0.82, 0.91);
  const fingertips = [coatTop[0] - 18 * release, coatTop[1] - 20 * release] as const;
  const shoulder = [699 - 8 * stay, 215] as const;
  const elbow = [748 - 6 * stay, 251 + 37 * stay] as const;
  let wrist = [fingertips[0] - 29, fingertips[1] - 11] as const;
  sleeveLine(p, shoulder, between(shoulder, elbow, 0.5), elbow, 17, 16, 14, "#b77785");
  sleeveLine(p, elbow, between(elbow, wrist, 0.55), wrist, 12, 10, 6, "#d59f8a");
  hand(p, wrist, fingertips, "#e2ad93", "#af7c77", "pinch", false, "rest", ease(release, .25, .76));
}

export function hem(p: Ink, t: number, options: PaintingOptions = {}) {
  const terraceEdge = blend("#a99191", "#edcba9", options.stepLight ?? 0.6);
  p.rect(0, 0, 960, 540, "#4e5166");
  for (let j = 0; j < 6; j++) {
    const x = -28 + 174 * j;
    p.path(
      `M ${x} 179 L ${x} 79 Q ${x + 5} 41 ${x + 72} 12 Q ${x + 135} 28 ${x + 152} 79 L ${x + 152} 179 Z`,
      "#8f8383",
      "#b7a599",
      5,
    );
    p.path(
      `M ${x + 13} 179 L ${x + 13} 84 Q ${x + 24} 49 ${x + 73} 29 Q ${x + 122} 41 ${x + 138} 83 L ${x + 138} 179 Z`,
      "#484c63",
    );
    p.path(
      `M ${x + 23} 173 L ${x + 23} 92 Q ${x + 38} 53 ${x + 72} 43 Q ${x + 112} 51 ${x + 127} 92 L ${x + 127} 173`,
      undefined,
      "#686b79",
      3,
    );
    p.line(
      [
        [x + 73, 38],
        [x + 73, 176],
      ],
      "#6e727c",
      3,
    );
    p.line(
      [
        [x + 13, 103],
        [x + 135, 103],
      ],
      "#666c78",
      2,
    );
  }
  for (const [j, y] of ([181, 220, 270, 332, 405, 469] as const).entries()) {
    p.rect(0, y, 960, 16 + 2 * j, "#ac9790");
    p.rect(0, y + 14 + 2 * j, 960, 17 + 2 * j, "#776c79");
    p.line(
      [
        [0, y],
        [960, y],
      ],
      terraceEdge,
      3,
    );
    for (let k = 0; k < 5; k++) {
      const x = 21 + 211 * k + (j % 2) * 72;
      p.line(
        [
          [x, y + 4],
          [x - 11, y + 13],
        ],
        "#91818a",
        2,
      );
    }
  }
  for (const x of [38, 922] as const) {
    for (let j = 0; j < 9; j++) {
      const angle = (j - 4) * 0.25;
      const xx = x + Math.sin(angle) * 65;
      const yy = 140 - 37 * Math.cos(angle);
      p.line(
        [
          [x, 185],
          [x + Math.sin(angle) * 24, 148],
          [xx, yy],
        ],
        "#768f83",
        3,
      );
      p.oval(xx, yy, 7, 4, "#c4bf9d");
    }
    p.path(
      `M ${x - 30} 160 L ${x + 29} 160 Q ${x + 27} 186 ${x + 9} 200 L ${x + 13} 216 L ${x - 12} 216 L ${x - 7} 201 Q ${x - 28} 187 ${x - 30} 160 Z`,
      "#aa9084",
    );
  }
  const crouch = ease(t, 0.25, 0.61) * (1 - ease(t, 0.69, 0.95));
  const done = ease(t, 0.63, 0.81);
  const meet = ease(t, 0.65, 0.9);
  const pinX = 512;
  const pinY = 387 + 27 * done;
  const fold = 25 * ((options.silkSlack ?? 0.5) - 0.5);
  const flutter = 3 * (options.hemFlutter ?? 0);
  p.path(
    `M 707 304 Q 644 332 590 363 Q 545 378 ${pinX} ${pinY} Q 476 ${384 + 53 * done + fold} 424 ${427 + fold * 0.64} Q 369 ${446 + fold} 316 439 Q 270 ${443 + flutter} 246 ${460 + flutter} Q 324 ${478 + flutter} 411 ${463 + fold * 0.45} Q 500 ${448 + fold} 566 456 Q 673 469 743 419 Z`,
    "#8fa7bc",
    "#5b718d",
    3.8,
  );
  p.path(
    `M 270 457 Q 348 462 398 ${449 + fold * 0.6} Q 472 ${434 + fold} 512 ${pinY + 4} Q 555 382 602 371`,
    undefined,
    "#bfbdc7",
    4,
  );
  p.path(`M 356 450 Q 449 ${449 + fold} 514 ${pinY + 13} Q 542 392 563 389`, undefined, "#7189a4", 3);
  p.oval(512, 389, 9, 6, "#cbb08a", "#765f62", 2);
  p.line(
    [
      [507, 387],
      [514, 386],
    ],
    "#f9d69f",
    2,
  );
  const lady = p.at(689 - 13 * meet, 131, 1.1, 2 - 3 * meet, -1);
  lady.path(
    "M -26 48 Q -5 67 19 48 L 39 59 Q 44 82 31 106 Q 37 147 59 178 Q 72 212 83 259 L 103 279 Q 52 298 -81 284 Q -67 260 -60 223 Q -53 164 -24 105 L -43 71 Z",
    "#7197b5",
    "#526c89",
    3.8,
  );
  lady.path("M -21 107 Q -4 172 -47 273 M 0 122 Q 17 182 -5 271 M 22 116 Q 48 194 55 269", undefined, "#99b5c4", 3.4);
  lady.path("M -27 104 Q 4 116 34 106 M -71 278 Q 11 290 81 278", undefined, "#c5c0b5", 3.8);
  lady.path("M -16 57 Q 4 68 21 55 Q 18 69 7 72 Q -5 73 -16 57 Z", "#dcae91");
  const ladyHead = lady.at(-2, 28, 0.42, 11 - 9 * meet);
  face(ladyHead, "#e5b59b", "#b98278", "#533b4a", "#9b7180", "bun", 1, 0.4 + 2 * meet);
  for (let j = 0; j < 5; j++) {
    ladyHead.oval(-35 + j * 8, -43 - 7 * Math.sin(j * 0.7), 4.5, 3.2, "#e5c8af");
  }
  const hip = [343 + 26 * crouch, 281 + 90 * crouch] as const;
  const rearStep = ease(crouch,0,.76);
  const heel = ease(crouch,.18,.90);
  const kneeL = [314 - 33 * crouch, 354 + 77 * crouch] as const;
  const footL = [299 - 85 * rearStep, 437 - 14 * heel - 11*Math.sin(Math.PI*rearStep)**2] as const;
  const kneeR = [369 + 46 * crouch, 354 - 14 * crouch] as const;
  const footR = [393, 437] as const;
  for (const [h, k, f, col, tilt] of [
    [[hip[0] - 11, hip[1]], kneeL, footL, "#726877",25*heel],
    [[hip[0] + 10, hip[1]], kneeR, footR, "#928493",0],
  ] as const) {
    sleeveLine(p, h, k, f, 20, 16, 11, col, "#5e586a");
    p.at(f[0], f[1], 1, tilt).path("M -11 -5 L 10 -7 Q 21 1 32 3 Q 35 12 24 12 L -14 12 Z", "#423b48");
  }
  const lean = 3 + 20 * crouch, radians = lean * Math.PI / 180;
  const man = p.at(hip[0] + 136 * Math.sin(radians), hip[1] - 136 * Math.cos(radians), 1, lean);
  man.path(
    "M -33 48 L 13 42 Q 41 42 53 62 Q 53 102 46 136 L 24 152 L 4 138 L -9 149 L -46 142 Q -47 104 -59 80 Q -62 60 -33 48 Z",
    "#c3b0a8",
    "#907e85",
    3,
  );
  man.path("M -21 48 L 1 61 L 11 49 L 25 48 L 19 70 L 8 93 L -16 70 Z", "#e7cfb4");
  man.path("M 6 63 L 14 65 L 13 84 L 8 92 L 5 83 Z", "#956775");
  man.line(
    [
      [-17, 52],
      [4, 88],
      [20, 58],
    ],
    "#9e8a90",
    3,
  );
  man.path("M -39 95 L -12 100 M 16 129 Q 27 127 37 125", undefined, "#a0888a", 3);
  face(man.at(-1, 29, 0.43, 5 + 11 * crouch), "#a77360", "#875a57", "#352f3c", "#7c5e60", "short", 1, 0.45 + 1.75 * meet);
  man.oval(21, 69, 5, 7, "#bb7981");
  const joint = [524, 274] as const;
  let mtip = between([392, 266], [510, 386], crouch);
  mtip = between(mtip, joint, meet);
  let a = man.xy(36, 59);
  const reach = Math.max(meet, crouch);
  let wr: Point = [mtip[0] - 12 - 12 * reach, mtip[1] - 22 + 17 * reach];
  let jointAngle = bendJoint(a[0], a[1], wr[0], wr[1], 66, 61, 1);
  let b: Point = [jointAngle.x, jointAngle.y];
  sleeveLine(p, a, b, wr, 15.5, 13, 9.5, "#c9b6ac", "#99888d");
  hand(p, wr, mtip, "#b9836e", "#95665e", "palm", false, "pinch", ease(crouch,.48,.84));
  const wtip = between([610, 274], [527, 275], meet);
  a = lady.xy(26, 57);
  wr = [wtip[0] + 14 + 9 * meet, wtip[1] - 13 + 9 * meet];
  jointAngle = bendJoint(a[0], a[1], wr[0], wr[1], 67, 63, -1);
  b = [jointAngle.x, jointAngle.y];
  const elbow = between(a, b, 0.48);
  sleeveLine(p, a, between(a, elbow, 0.5), elbow, 13, 12, 11, "#7196b2");
  sleeveLine(p, elbow, b, wr, 9.5, 8.5, 5.8, "#d7a28d");
  hand(p, wr, wtip, "#e3b097", "#ad7e76", "rest", true);
  const other = lady.xy(-39, 78);
  sleeveLine(p, other, [727, 250], [709, 292], 11, 9, 6, "#dcaa94");
  hand(p, [709, 288], [698, 314], "#e1ac95", "#b5857b", "pinch");
  for (let j = 0; j < 7; j++) {
    const x = 678 + j * 7;
    const y = 296 + 4 * Math.abs(3 - j);
    p.line(
      [
        [698, 323],
        [x, y],
      ],
      "#637f72",
      2,
    );
    p.oval(x, y, 5, 5, ["#dac2b3", "#c78f93", "#b9b897"][j % 3]);
  }
}

export function sleeve(p: Ink, t: number, options: PaintingOptions = {}) {
  p.rect(0, 0, 960, 540, "#453b4b");
  p.rect(12, 0, 936, 540, "#70737d");
  for (const [x, angle] of [
    [27, -4],
    [506, 4],
  ] as const) {
    const q = p.at(x + 209, 164, 1, angle);
    q.path(
      "M -211 -117 Q -190 -135 -155 -124 Q -65 -111 21 -127 Q 129 -137 186 -119 Q 211 -99 199 -45 Q 213 36 194 89 Q 202 120 156 120 Q 77 108 12 126 Q -111 140 -184 115 Q -214 102 -199 60 Q -213 -8 -195 -53 Q -210 -91 -211 -117 Z",
      "#c2aba0",
      "#8c7c80",
      4,
    );
    q.path("M -189 -105 Q -106 -95 -26 -106 M 171 -92 Q 185 -51 171 -19 M -169 100 Q -119 105 -73 100", undefined, "#e0c6ae", 3);
    for (let j = 0; j < 6; j++) {
      const px = -156 + j * 53;
      const py = -86 + 5 * Math.sin(j * 2);
      q.line(
        [
          [px, py],
          [px + 6, py - 7],
          [px + 12, py - 8],
        ],
        "#9c9b90",
        2.5,
      );
    }
  }
  p.path("M 0 313 Q 142 264 249 284 Q 355 280 485 307 Q 570 329 668 288 Q 808 259 960 319 L 960 540 L 0 540 Z", "#698a8a");
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 3; j++) {
      const x = -42 + i * 128;
      const y = 342 + j * 81 + (i % 2) * 15;
      p.poly(
        [
          [x, y],
          [x + 60, y - 34],
          [x + 119, y + 2],
          [x + 62, y + 40],
        ],
        ["#648082", "#84918f", "#71888a", "#88968e"][(i + 2 * j) % 4],
      );
      p.line(
        [
          [x, y],
          [x + 60, y - 34],
          [x + 119, y + 2],
          [x + 62, y + 40],
          [x, y],
        ],
        "#a5ad9d",
        2.7,
      );
      if ((i + j) % 3 === 1) {
        p.line(
          [
            [x + 33, y + 2],
            [x + 61, y - 13],
            [x + 89, y + 2],
          ],
          "#b0b2a1",
          2.2,
        );
      }
    }
  }
  const reach = ease(t, 0.27, 0.63);
  const cover = ease(t, 0.68, 0.91);
  const affection = ease(t, 0.55, 0.9);
  const man = p.at(188, 146, 1.29, 9 - 4 * affection);
  man.path("M -35 44 L 11 42 Q 51 50 67 75 Q 85 104 81 156 L 54 182 L -121 188 Q -114 114 -83 76 Z", "#995f74");
  man.path("M -32 50 L -1 63 L 13 53 L 30 55 L 12 80 L 0 74 L -13 83 L -40 63 Z", "#be8a8c");
  man.path("M -1 78 L -3 162 M -61 116 Q -80 139 -86 156", undefined, "#7d5064", 3);
  face(man, "#bc8c78", "#986c68", "#9b8f93", "#d1c2b4", "short", 1, 0.55 + affection, true);
  const wife = p.at(773, 158, 1.24, -9 + 3 * affection, -1);
  wife.path("M -36 44 L 15 42 Q 55 50 70 80 Q 88 120 77 161 L 59 183 L -118 179 Q -104 111 -78 77 Z", "#689996");
  wife.path("M -31 47 Q -6 80 20 46 L 34 55 Q 4 104 -36 73 Z", "#a4bba7");
  wife.path("M -66 87 Q -47 121 -55 152 M 39 85 Q 46 111 44 126", undefined, "#527e81", 3);
  face(wife, "#e1b8a1", "#bd8d82", "#a39b99", "#d6c8b6", "bun", 1, 1 + affection, true);
  p = p.at(0, -2.2 * (options.quiltBreath ?? 0));
  const supportA = [97, 292] as const;
  const supportB = [171, 376] as const;
  const supportC = [430, 346] as const;
  sleeveLine(p, supportA, supportB, supportC, 29, 35, 27, "#98586f", "#734c61");
  p.path("M 128 331 Q 170 339 186 360 M 202 379 Q 289 381 350 363 M 246 366 Q 298 362 342 349", undefined, "#ba7d87", 3.2);
  p.path("M 402 324 Q 424 316 460 315 L 492 316 Q 499 341 487 366 L 423 381 L 401 364 Z", "#c5868d", "#814f65", 3);
  p.path(
    "M 475 325 Q 494 313 514 317 L 551 322 Q 561 326 559 332 L 542 332 L 558 335 Q 568 340 560 345 L 539 344 L 553 348 Q 558 352 549 355 L 527 354 Q 513 364 492 360 L 477 359 Z",
    "#c79881",
  );
  const button = [466, 344] as const;
  const gone = ease(t, 0.28, 0.72);
  p.path("M 402 331 Q 424 318 445 317 L 476 319 L 479 345 Q 470 359 438 367 L 411 370 Z", "#bb7f87");
  const slit = between([445, 324], [465, 343], gone);
  const flap = [
    [402, 323],
    [432, 311],
    [slit[0] + 10, slit[1] - 12],
    [slit[0] + 15, slit[1] + 3],
    [slit[0] - 7, slit[1] + 10],
    [419, 353],
  ] as const;
  p.poly(flap, "#d59b9a", "#ad7481", 2.8);
  p.line(
    [
      [slit[0] - 8, slit[1] + 4],
      [slit[0] + 8, slit[1] - 5],
    ],
    "#744b5d",
    4.5,
  );
  const pearlLight = options.pearlLight ?? 0.55;
  p.oval(...button, 10, 8, blend("#c09a8c", "#fff0bf", pearlLight), "#9e7d76", 2);
  p.oval(463, 340, 1.5 + 2 * pearlLight, 1 + pearlLight, "#fff0cf");
  p.oval(463, 342, 1.5, 1.5, "#8a6d69");
  p.oval(468, 345, 1.5, 1.5, "#8a6d69");
  let herTip = between([602, 330], [472, 341], reach);
  herTip = between(herTip, [475, 344], cover);
  const wA = [694, 275] as const;
  const wB = between([678, 332], [643, 365], reach);
  const wWr = [herTip[0] + 57, herTip[1] + 9] as const;
  sleeveLine(p, wA, between(wA, wB, 0.63), wB, 23, 18, 15, "#64948f", "#537c7f");
  const fore = between(wB, wWr, 0.48);
  sleeveLine(p, wB, fore, wWr, 15, 13, 8, "#deb09a", "#ba8a80");
  hand(p, wWr, herTip, "#e6bda3", "#bb8d82", "pinch", true, "rest", ease(cover,.28,.76));
  const withdraw = ease(t, 0.25, 0.53) * (1 - cover);
  const hisTip = [
    464 + 32 * cover - 21 * withdraw,
    332 + 11 * cover - 52 * withdraw + 3.6 * Math.sin(45 * t) * (1 - reach),
  ] as const;
  const mA = [252, 245] as const;
  const mB = [290, 289 - 18 * withdraw] as const;
  const mWr = [hisTip[0] - 57, hisTip[1] - 17] as const;
  sleeveLine(p, mA, mB, between(mB, mWr, 0.46), 21, 20, 14, "#9e6478", "#784f65");
  const sleeveEnd = between(mB, mWr, 0.46);
  sleeveLine(p, sleeveEnd, between(sleeveEnd, mWr, 0.58), mWr, 13, 11, 8, "#bb8977");
  hand(p, mWr, hisTip, "#c69a85", "#986f66", "pinch", true, "rest", ease(cover,.21,.64));
}
