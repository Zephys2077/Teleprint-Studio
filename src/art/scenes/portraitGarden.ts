import { hash, light, TAU } from "../grid";
import { PortraitPaper, type InkPath } from "./portraitPaper";

const bough: InkPath[] = [
  ["M -15 -4 C 20 10 52 45 80 76 Q 103 102 129 109", 0, 0x6b7269, 5],
  ["M 39 37 Q 49 15 33 4 Q 26 23 39 37 Z", 0x789189],
  ["M 51 46 Q 29 47 21 34 Q 44 34 51 46 Z", 0x93977a],
  ["M 66 61 Q 70 39 57 27 Q 52 51 66 61 Z", 0x7c8a86],
  ["M 80 76 Q 58 80 47 65 Q 70 61 80 76 Z", 0x85927d],
  ["M 98 95 Q 102 72 88 60 Q 82 83 98 95 Z", 0x909a7f],
  ["M 107 100 Q 83 107 70 95 Q 90 86 107 100 Z", 0x718577],
  ["M 129 109 Q 115 89 103 84 Q 105 105 129 109 Z", 0xa2a283],
];
const sedge: InkPath[] = [
  ["M 0 0 Q -8 -50 -37 -99 Q -8 -72 3 -10 Z", 0x6a8b7e],
  ["M 1 0 Q 6 -58 39 -88 Q 18 -53 4 0 Z", 0x7f9e8e],
  ["M -2 0 Q -25 -32 -61 -35 Q -36 -40 -19 -25 Z", 0x506f6c],
  ["M 0 0 Q 16 -78 2 -130", 0, 0x9a9f7c, 3.7],
  ["M 2 -124 Q -9 -133 -4 -149 Q 5 -147 7 -136 Z", 0xb3aa85],
];
const thyme: InkPath[] = [
  ["M 0 0 Q 14 -27 -3 -70", 0, 0x93ab87, 3.6],
  ["M 3 -16 Q -17 -15 -21 -28 Q -2 -33 3 -16 Z", 0x759e83],
  ["M 6 -26 Q 11 -45 28 -45 Q 29 -30 6 -26 Z", 0x98b489],
  ["M 5 -39 Q -11 -38 -20 -50 Q -4 -56 5 -39 Z", 0x7da286],
  ["M 3 -49 Q 10 -60 20 -64 Q 29 -47 3 -49 Z", 0xa3b88c],
  ["M 0 -59 Q -13 -61 -17 -73 Q -4 -79 0 -59 Z", 0x89a780],
];

export function gardenMargins(p: PortraitPaper, herbs = false) {
  const extra = Math.max(0, -p.top),
    wide = Math.max(0, -p.left);
  if (extra > 35 || wide > 60) {
    for (let k = 0; k < 4; k++) {
      const mirror = k % 2 !== 0,
        scale = (k < 2 ? 1.4 : 0.78) * (1 + Math.min(extra, 350) / 700);
      const x =
        (mirror ? p.right : p.left) + (mirror ? -1 : 1) * (k < 2 ? 20 : 122);
      p.paint(bough, {
        x,
        y: p.top - (k < 2 ? 16 : 38),
        scaleX: mirror ? -scale : scale,
        scaleY: scale,
        degrees: (mirror ? -1 : 1) * (7 + 3 * Math.sin((TAU * p.t) / 10 + k)),
        shade: herbs ? 0.85 : 0.72,
      });
    }
  }
}

export function gardenFloor(p: PortraitPaper, herbs = false) {
  const extra = Math.max(0, p.bottom - 568),
    wide = Math.max(0, -p.left);
  if (extra < 25 && wide < 70) return;
  const count = Math.ceil((p.right - p.left) / 68);
  for (let i = 0; i < count; i++) {
    const u = (i + 0.3) / count,
      x = p.left + u * (p.right - p.left);
    if (extra < 25 && x > -20 && x < 1020) continue;
    const h = hash(i, 11, p.scene.seed);
    const y = p.bottom + 11 + 17 * Math.sin(i * 2.41);
    const scale = 0.82 + 0.54 * h + Math.min(extra, 300) / 640;
    p.paint(herbs ? thyme : sedge, {
      x,
      y,
      scaleX: scale * (i % 3 === 0 ? -1 : 1),
      scaleY: scale,
      degrees:
        10 * Math.sin(i * 0.73) + 3.4 * Math.sin((TAU * p.t) / 5 + i * 0.52),
      shade: 0.55 + 0.22 * h,
    });
  }
  if (herbs && extra > 100) {
    const y = p.bottom - extra * 0.37;
    const shade = light(p.scene.colors[1], 0.54);
    for (let i = 0; i < 7; i++) {
      const x = p.left + ((p.right - p.left) * i) / 7;
      p.line(
        x,
        y + 7 * Math.sin(i),
        x + (p.right - p.left) / 7,
        y + 7 * Math.sin(i + 1),
        2.6,
        shade,
      );
    }
  }
}
