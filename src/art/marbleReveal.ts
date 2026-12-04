import { clamp, hash, light, mix, type Scene } from "./grid";
import type { MythPlate } from "./mythTypes";
import { blankHold, drawingSeconds } from "./timing";
import { developMarbleGround } from "./marbleGround";

function ease(t: number) {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
}

/** Read the edges of the actual moving impression, then lay the colored inks over the silver drawing. */
export function carveRelief(scene: Scene, plate: MythPlate, margin?: number[]) {
  const clock = scene.formationTime ?? scene.time;
  if (clock >= drawingSeconds) return;
  const { grid, colors } = scene;
  const source = grid.data;
  grid.data = new Uint8Array(source.length);
  if (clock <= blankHold) return;

  const { cols, rows } = grid;
  const tone = new Float32Array(cols * rows);
  for (let i = 0; i < tone.length; i++) {
    const k = i * 4;
    if (source[k + 3] > 32)
      tone[i] =
        (source[k] * 0.27 + source[k + 1] * 0.55 + source[k + 2] * 0.18) / 255;
  }
  const [eyeX, eyeY] = plate.focus,
    [detailX, detailY] = plate.accent;
  const angle = Math.atan2(detailY - eyeY, detailX - eyeX);
  const dx = Math.cos(angle),
    dy = Math.sin(angle);
  const silver = mix(0xe0ded0, colors[3], 0.35);
  grid.each((x, y, col, row) => {
    const i = row * cols + col,
      k = i * 4;
    const glyph = source[k + 3];
    if (glyph <= 32) return;
    const wx = x - eyeX,
      wy = y - eyeY;
    const distance = Math.hypot(wx, wy * 0.92);
    const across = wx * dy - wy * dx;
    const along = wx * dx + wy * dy;
    // Work across the two eyes first, then down the cheek and shoulder.
    // The second centre gives a curl, a hand or a fold its own entrance.
    const eyeLine = Math.hypot(wx * 0.76, wy * 1.65);
    const order = clamp(Math.min(
      eyeLine / 66,
      0.55 + Math.hypot(x - detailX, y - detailY) / 76,
    ));
    const east = tone[col + 1 < cols ? i + 1 : i],
      west = tone[col ? i - 1 : i];
    const north = tone[row ? i - cols : i],
      south = tone[row + 1 < rows ? i + cols : i];
    const level = tone[i];
    const relief = Math.max(
      Math.abs(east - west),
      Math.abs(north - south),
      level - Math.min(north, south, east, west),
    );
    const grain = hash(col, row, scene.seed);
    const outline = ease((relief - 0.035) * 6.2);
    const cut = blankHold + order * 2.05 + 0.07 * grain;
    if (clock <= cut) return;
    const line = outline * ease((clock - cut) / 0.29);
    const tooth =
      0.5 + 0.5 * Math.cos(across * 1.23 + Math.sin(along * 0.12) * 2.4);
    const hatch = ease(
      (clock - 1.28 - 0.95 * order - 0.38 * (1 - level) - 0.26 * tooth) / 0.85,
    );
    const cheek = distance / 72;
    const wash = ease((clock - 2.62 - order * 1.54 - 0.38 * Math.min(1, cheek) - 0.13 * tooth) / 1.22);
    const ink = (source[k] << 16) | (source[k + 1] << 8) | source[k + 2];
    if (wash >= 1) {
      grid.cell(col, row, String.fromCharCode(glyph), ink);
      return;
    }
    if (line + hatch < 0.012) return;
    const pencil = light(silver, clamp(0.27 + 0.7 * level + 0.18 * line));
    const engraving = mix(
      plate.paper,
      pencil,
      Math.max(line * 0.84, hatch * (0.21 + 0.55 * level)),
    );
    const mark =
      line > 0.25 && hatch < 0.38
        ? Math.abs(north - south) > Math.abs(east - west) * 1.6
          ? "-"
          : Math.abs(east - west) > Math.abs(north - south) * 1.6
            ? "|"
            : (north - south) * (east - west) < 0
              ? "/"
              : "\\"
        : hatch < 0.62 && tooth < 0.52
          ? ":"
          : String.fromCharCode(glyph);
    grid.cell(col, row, mark, mix(engraving, ink, wash));
  });
  if (margin) developMarbleGround(scene, margin, source, plate.paper, clock);
}
