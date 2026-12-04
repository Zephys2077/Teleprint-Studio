import { clamp, type Scene } from "../grid";

/** A hundred units span the sheet vertically. Physical details keep their proportions. */
export class LandscapePaper {
  readonly width: number;
  readonly column: number;
  readonly row: number;
  constructor(private readonly scene: Scene) {
    const { grid } = scene;
    const scale = 100 / (grid.rows * grid.dy);
    this.width = grid.cols * grid.dx * scale;
    this.column = grid.dx * scale;
    this.row = grid.dy * scale;
  }

  mark(x: number, y: number, glyph: string, ink: number) {
    this.scene.grid.cell(
      Math.floor(x / this.column),
      Math.floor(y / this.row),
      glyph,
      ink,
    );
  }

  line(
    x: number,
    y: number,
    x2: number,
    y2: number,
    ink: number,
    glyph?: string,
  ) {
    const dx = x2 - x,
      dy = y2 - y;
    const steps =
      Math.ceil(
        1.4 * Math.max(Math.abs(dx) / this.column, Math.abs(dy) / this.row),
      ) || 1;
    const stroke =
      glyph ||
      (Math.abs(dx) < Math.abs(dy) * 0.48
        ? "|"
        : Math.abs(dy) < Math.abs(dx) * 0.23
          ? "_"
          : dx * dy < 0
            ? "/"
            : "\\");
    for (let n = 0; n <= steps; n++)
      this.mark(x + (dx * n) / steps, y + (dy * n) / steps, stroke, ink);
  }
}

export function smooth(x: number) {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
}

export function cycleSince(time: number, start: number, period: number) {
  return (((time - start) % period) + period) % period;
}
