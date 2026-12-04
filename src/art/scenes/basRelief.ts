import { clamp, hash, light, mix, TAU, type Scene } from "../grid";
import { FigurePress } from "./figurePress";
import type { Point } from "./engraving";

export function reliefFrame(s: Scene) {
  return FigurePress.frame(s, 830, 1030, 500, 550);
}

export function turnOfMyth(s: Scene) {
  const swell = 0.5 + 0.5 * Math.cos((TAU * (s.time - 9)) / 12);
  return swell * swell * (0.38 + 0.62 * s.value.gesture);
}

export function gilt(p: FigurePress) {
  return p.ink(4, 0.71 + 0.51 * p.scene.value.lustre);
}

export function arc(
  p: FigurePress,
  x: number,
  y: number,
  rx: number,
  ry: number,
  from: number,
  to: number,
  pigment: number,
) {
  const points: Point[] = [];
  const n = Math.ceil((Math.abs(to - from) * Math.max(rx, ry)) / 7);
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n;
    points.push([x + rx * Math.cos(a), y + ry * Math.sin(a)]);
  }
  p.stroke(points, pigment);
}

export function leaf(p: FigurePress, scale: number, shade: number) {
  const blade = p.pose(0, 0, 0, 0, 0, scale);
  blade.path("M 0 0 Q -33 -17 -54 -62 Q -3 -53 0 0 Z", shade, "linen", 0.64);
  blade.trace("M 0 0 Q -18 -24 -50 -57", light(shade, 1.24));
  blade.trace(
    "M -12 -19 Q -24 -21 -31 -29 M -25 -35 L -29 -46",
    light(shade, 0.65),
  );
}

// Cut denser signs into the planes that catch the raking light. The underlying
// ink shapes already describe the eyelid, lips and nostril, so their values survive.
export function polishStone(p: FigurePress, frontal = false) {
  const g = p.scene.grid,
    corners = [
      [0, 0],
      [235, 0],
      [235, 262],
      [0, 262],
    ].map(([x, y]) => p.point(x, y));
  const xs = corners.map((pt) => pt[0]),
    ys = corners.map((pt) => pt[1]);
  const brightest = p.scene.colors[3],
    peak = Math.max(
      brightest >> 16,
      (brightest >> 8) & 255,
      brightest & 255,
      1,
    );
  g.region(
    Math.min(...xs),
    Math.min(...ys),
    Math.max(...xs),
    Math.max(...ys),
    (wx, wy, col, row) => {
      const [x, y] = p.local(wx, wy),
        u = (x - 121) / 114,
        v = (y - 129) / 130;
      if (u * u + v * v > 1 || x < 19 || y > 249) return;
      const k = (row * g.cols + col) * 4,
        code = g.data[k + 3];
      if (
        code <= 32 ||
        code === 45 ||
        code === 47 ||
        code === 92 ||
        code === 124
      )
        return;
      const r = g.data[k],
        green = g.data[k + 1],
        b = g.data[k + 2];
      const base = Math.max(r, green, b) / peak;
      const temple = Math.exp(
        -(((u - 0.27) / 0.63) ** 2 + ((v + 0.52) / 0.52) ** 2),
      );
      const cheek = Math.exp(
        -(
          ((u - (frontal ? 0.43 : 0.55)) / 0.38) ** 2 +
          ((v - 0.23) / 0.28) ** 2
        ),
      );
      const ridge = Math.exp(
        -(((u - (frontal ? 0.08 : 0.7)) / 0.17) ** 2 + ((v - 0.07) / 0.4) ** 2),
      );
      const jaw = Math.exp(
        -(((u + 0.43) / 0.42) ** 2 + ((v - 0.39) / 0.6) ** 2),
      );
      const grazing =
        1.0 +
        (0.12 + 0.23 * p.scene.value.lustre) * (temple + cheek + 0.78 * ridge) -
        0.28 * jaw -
        0.2 * (1 - Math.sqrt(Math.max(0, 1 - u * u - v * v)));
      const hatch = clamp(
        (base * grazing - 0.15) * 1.06 +
          0.11 * (hash(col, row, p.scene.seed) - 0.5),
      );
      const cuts = ":;itxnouO0QWM";
      g.cell(
        col,
        row,
        cuts[Math.round(hatch * (cuts.length - 1))],
        light((r << 16) | (green << 8) | b, grazing),
      );
    },
  );
}

// The nose, philtrum, lips and chin share a single unbroken silhouette.
// Origin at the crown. The nape ends at (42, 308), the collar at (176, 348).
export function carveProfile(p: FigurePress, downwardEye = 0, narrow = 1) {
  const q = p.pose(0, 0, 0, 0, 0, narrow, 1);
  const shade = q.blend(1, 2, 0.44),
    skin = q.ink(2, 0.98),
    high = q.blend(2, 3, 0.62);
  const hollow = q.blend(0, 1, 0.42),
    lip = q.blend(0, 2, 0.41);
  q.path(
    "M 39 153 Q 52 213 53 248 Q 57 284 24 312 Q 79 334 177 349 L 205 317 Q 147 302 152 267 L 159 237 Z",
    shade,
    "skin",
    0.63,
  );
  q.path(
    "M 124 218 Q 154 240 151 273 Q 150 305 194 319 Q 160 326 128 303 Q 113 281 105 260 Z",
    skin,
    "skin",
    0.58,
  );
  q.path(
    "M 32 45 C 78 -4 157 1 190 53 Q 207 79 203 102 L 203 119 Q 202 133 210 148 L 229 176 Q 233 183 221 185 L 207 185 Q 203 193 213 201 Q 215 204 206 207 Q 216 213 205 218 L 199 220 Q 204 240 187 248 Q 171 253 146 246 Q 116 241 82 215 Q 62 195 46 180 Q 24 183 18 149 Q 10 116 27 114 Z",
    skin,
    "skin",
    0.72,
  );
  q.path(
    "M 37 42 Q 100 1 154 30 Q 105 47 94 95 Q 82 135 105 179 Q 84 180 83 198 L 104 224 Q 79 211 53 181 Q 17 179 20 142 Q 21 105 44 104 Z",
    shade,
    "skin",
    0.59,
  );
  q.path(
    "M 106 159 Q 137 142 173 156 Q 181 168 191 175 Q 170 174 153 184 Q 132 189 103 184 Z",
    q.blend(2, 3, 0.3),
    "skin",
    0.64,
  );
  q.path(
    "M 173 64 Q 192 68 194 91 L 193 104 Q 175 98 159 102 Q 166 89 173 64 Z",
    high,
    "skin",
    0.73,
  );
  q.path(
    "M 139 112 Q 162 101 184 111 L 194 121 Q 170 111 154 117 Z",
    hollow,
    "skin",
    0.57,
  );
  const eye = q.pose(0, downwardEye);
  eye.path(
    "M 150 133 Q 170 122 188 132 Q 177 144 160 138 Z",
    q.blend(2, 3, 0.68),
    "skin",
    0.7,
  );
  eye.trace(
    "M 145 132 Q 169 119 188 131 L 192 133 M 160 139 Q 178 143 187 133",
    hollow,
  );
  eye.oval(177, 132, 4.1, 5.5, q.ink(0, 0.61), "glaze");
  q.trace("M 199 135 Q 205 159 222 177 M 207 185 Q 200 182 196 184", shade);
  q.path(
    "M 201 197 Q 209 195 213 201 L 205 205 L 189 206 Q 198 202 201 197 Z",
    lip,
    "skin",
    0.65,
  );
  q.trace("M 190 207 Q 201 208 211 205 M 196 220 L 203 219", hollow);
  q.trace("M 170 244 Q 195 249 199 233", high);
  q.path(
    "M 38 129 Q 24 114 22 135 Q 21 159 44 171 Q 57 167 49 148 Z",
    q.blend(1, 2, 0.72),
    "skin",
    0.66,
  );
  q.trace("M 30 133 Q 39 125 45 149 Q 35 141 35 154", hollow);
  polishStone(q);
}

export function bindHair(p: FigurePress, knot = false) {
  const dark = p.ink(0, 0.95),
    middle = p.blend(0, 1, 0.64),
    lit = p.blend(1, 2, 0.35);
  p.path(
    "M 40 156 Q 15 134 25 119 Q 44 107 59 139 Q 62 98 106 76 Q 140 61 163 28 Q 183 43 198 65 Q 193 20 153 3 Q 90 -24 35 11 C -8 34 -16 83 1 128 Q 8 167 42 185 Z",
    dark,
    "fur",
    0.68,
  );
  p.trace(
    "M 2 102 Q -4 26 76 9 Q 119 -4 165 18 M 7 123 Q 3 77 50 50 Q 110 25 144 8 M 32 115 Q 28 79 87 53 Q 133 35 153 15 M 46 124 Q 53 84 108 61 Q 145 44 162 26",
    middle,
  );
  p.trace(
    "M 18 71 Q 53 32 113 25 M 54 96 Q 87 61 121 52 M 106 67 Q 142 54 155 40",
    lit,
  );
  if (knot) {
    p.oval(-4, 129, 43, 40, middle, "fur");
    arc(p, -4, 129, 38, 33, 0.4, 5.9, lit);
    arc(p, -3, 130, 24, 21, -1.3, 3.8, dark);
    arc(p, -2, 131, 13, 11, 0, 4.8, lit);
  }
}

export function flutedMantle(
  p: FigurePress,
  outline: string,
  folds: readonly string[],
) {
  p.path(outline, p.ink(1, 0.91), "cloth", 0.7);
  for (let i = 0; i < folds.length; i++) {
    const ink = mix(p.ink(1, 0.65), p.ink(3), clamp(0.65 - 0.09 * (i % 4)));
    p.pose(2.5, 4.5).trace(folds[i], p.ink(0, 0.83));
    p.trace(folds[i], ink);
  }
}
