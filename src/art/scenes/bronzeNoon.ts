import { TAU, type Scene } from "../grid";
import { FigurePress } from "./figurePress";

export function setYoke(p: FigurePress) {
  const { left, right, top, bottom } = p.bounds();
  const iron = p.ink(0, 0.53);
  for (const x of [Math.max(-9, left + 3), Math.min(206, right - 3)]) {
    p.polygon(
      [
        [x - 7, top],
        [x + 5, top],
        [x + 7, bottom],
        [x - 4, bottom],
      ],
      p.ink(0, 0.27),
      "wood",
    );
    p.stroke(
      [
        [x - 4, top],
        [x - 1, bottom],
      ],
      iron,
    );
  }
  p.stroke(
    [
      [left, 98],
      [49, -4],
    ],
    iron,
  );
  p.stroke(
    [
      [right, 93],
      [155, -4],
    ],
    iron,
  );
  p.polygon(
    [
      [left, 3],
      [right, -2],
      [right, 11],
      [left, 16],
    ],
    p.ink(1, 0.67),
    "wood",
  );
  p.stroke(
    [
      [left, 7],
      [right, 2],
    ],
    p.ink(2, 0.64),
  );
  p.path(
    "M 58 12 L 140 10 L 139 20 L 122 26 L 79 28 L 59 23 Z",
    p.ink(1),
    "wood",
  );
  for (const x of [65, 79, 120, 135]) {
    p.stroke(
      [
        [x, 12],
        [x + 1, 23],
      ],
      p.ink(0, 0.92),
    );
    p.fleck(x, 18, "o", p.ink(4, 0.87));
  }
  p.oval(100, 24, 6, 5, p.ink(0), "glaze");
  p.fleck(100, 24, "@", p.ink(4));
}

export function castBell(b: FigurePress, shine: number) {
  b.path(
    "M 92 26 Q 89 30 90 35 Q 72 35 68 46 C 63 60 67 90 49 105 Q 40 111 43 117 Q 92 129 156 118 Q 160 113 151 108 C 129 91 136 60 128 44 Q 124 35 108 34 L 106 26 Z",
    b.ink(2, 0.92),
    "glaze",
    0.69,
  );
  b.path(
    "M 92 38 Q 79 42 78 56 Q 76 89 65 104 L 50 112 Q 53 105 60 98 Q 65 87 66 65 Q 67 39 86 37 Z",
    b.ink(1, 0.83),
    "glaze",
  );
  b.path(
    "M 112 39 Q 123 41 125 54 Q 126 84 134 96 L 140 104 Q 130 101 126 94 Q 119 78 119 59 Q 118 47 112 39 Z",
    b.ink(3, 0.88),
    "glaze",
  );
  b.trace("M 69 48 Q 97 42 129 47 M 68 52 Q 98 46 129 51", b.ink(3, 0.93));
  b.trace("M 61 91 Q 101 86 137 93 M 57 99 Q 98 95 141 99", b.ink(1, 0.84));
  const letters = ["I", "V", "B", "I", "L", "A", "T", "E"];
  letters.forEach((glyph, index) => {
    const x = 73 + index * 7.2;
    const y = 94 + (x - 99) ** 2 / 600;
    b.fleck(x, y, glyph, b.ink(4, shine));
  });
  b.oval(100, 116.8, 56.5, 12.2, b.ink(3), "glaze");
  b.oval(100, 117.2, 50.6, 9.4, b.ink(0, 0.3), "glaze", 0.27);
  b.trace("M 45 116 Q 80 132 126 126 Q 144 124 154 118", b.ink(4, 0.95));
  b.trace("M 53 112 Q 93 101 146 112", b.ink(1));
}

export function strikeLip(b: FigurePress, phase: number) {
  const travel = Math.cos(phase);
  const x = 100 + 45.4 * travel;
  const y = 121 - 4.8 * travel * travel;
  const rail = 109 + 5 * travel * travel;
  b.stroke(
    [
      [100 + 34.8 * travel, rail],
      [x, y],
    ],
    b.ink(2, 0.93),
  );
  b.oval(x, y, 5.5, 4.9, b.ink(4, 0.91), "glaze", 0.84);
  b.stroke(
    [
      [x - 3.3, y - 2.1],
      [x - 0.3, y - 3.3],
    ],
    b.ink(4, 0.97),
  );
}

export function renderBronzeNoon(s: Scene) {
  const p = FigurePress.frame(s, 152, 147, 100, 72);
  const phase = ((s.time - 8.5) * TAU) / 6;
  const angle = (0.08 + (0.25 * s.value.swing) / 100) * Math.sin(phase + 0.88);
  const shine =
    0.43 + (s.value.relief / 105) * (0.77 + 0.23 * Math.cos(phase - 0.4));
  setYoke(p);
  const bell = p.pose(0, 0, angle, 100, 24);
  castBell(bell, shine);
  strikeLip(bell, phase);
}
