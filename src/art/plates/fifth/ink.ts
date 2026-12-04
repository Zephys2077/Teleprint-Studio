type Point = [number, number];
type Points = ReadonlyArray<readonly number[]>;
type Matrix = [number, number, number, number, number, number];
type Warp = (x: number, y: number) => Point;

const identity: Matrix = [1, 0, 0, 1, 0, 0];
const contours = new Map<string, Path2D>();

/** xy() stays in authored coordinates when a hand and its prop use different frames. */
export class Ink {
  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    private readonly viewport: Matrix,
    private readonly matrix: Matrix = identity,
    private readonly bend?: Warp,
  ) {}

  xy(x: number, y: number): Point {
    if (this.bend) [x, y] = this.bend(x, y);
    const [a, b, c, d, e, f] = this.matrix;
    return [a * x + c * y + e, b * x + d * y + f];
  }

  at(x: number, y: number, scale = 1, degrees = 0, mirror = 1) {
    const [a, b, c, d] = this.matrix;
    const angle = (degrees * Math.PI) / 180;
    const co = Math.cos(angle) * scale,
      si = Math.sin(angle) * scale;
    return new Ink(this.ctx, this.viewport, [
      mirror * (a * co + c * si),
      mirror * (b * co + d * si),
      c * co - a * si,
      d * co - b * si,
      ...this.xy(x, y),
    ]);
  }

  warp(bend: Warp) {
    return new Ink(this.ctx, this.viewport, this.matrix, bend);
  }

  private begin() {
    const [a, b, c, d, e, f] = this.matrix;
    const [sx, , , sy, ox, oy] = this.viewport;
    this.ctx.setTransform(
      sx * a,
      sy * b,
      sx * c,
      sy * d,
      sx * e + ox,
      sy * f + oy,
    );
  }

  private finish(
    path: Path2D,
    fill?: string | null,
    edge?: string | null,
    width = 3,
  ) {
    this.begin();
    if (fill) {
      this.ctx.fillStyle = fill;
      this.ctx.fill(path);
    }
    if (edge && width > 0) {
      this.ctx.strokeStyle = edge;
      this.ctx.lineWidth = width;
      this.ctx.stroke(path);
    }
  }

  private vertices(points: Points, closed: boolean) {
    const path = new Path2D();
    for (let i = 0; i < points.length; i++) {
      let [x, y] = points[i];
      if (this.bend) [x, y] = this.bend(x, y);
      if (i === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    }
    if (closed) path.closePath();
    return path;
  }

  rect(x: number, y: number, w: number, h: number, fill: string) {
    this.begin();
    this.ctx.fillStyle = fill;
    this.ctx.fillRect(x, y, w, h);
  }

  insideRect(x: number, y: number, width: number, height: number, draw: () => void) {
    this.ctx.save();
    try {
      this.begin();
      const aperture = new Path2D();
      aperture.rect(x, y, width, height);
      this.ctx.clip(aperture);
      draw();
    } finally {
      this.ctx.restore();
    }
  }

  oval(
    x: number,
    y: number,
    rx: number,
    ry: number,
    fill?: string | null,
    edge?: string | null,
    width = 3,
  ) {
    if (rx <= 0 || ry <= 0) return;
    const path = new Path2D();
    path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    this.finish(path, fill, edge, width);
  }

  line(points: Points, edge: string, width = 3) {
    this.finish(this.vertices(points, false), null, edge, width);
  }

  poly(points: Points, fill: string, edge?: string | null, width = 3) {
    this.finish(this.vertices(points, true), fill, edge, width);
  }

  path(drawing: string, fill?: string | null, edge?: string | null, width = 3) {
    if (!this.bend) {
      let path = contours.get(drawing);
      if (!path) {
        path = new Path2D(drawing);
        // Inked outlines use whole design units. Subpixel poses stay out of
        // this cache so a long session cannot accumulate paths for each frame.
        if (!drawing.includes(".") && contours.size < 2400)
          contours.set(drawing, path);
      }
      this.finish(path, fill, edge, width);
      return;
    }
    // Deform the shoulder of the cat in the basin while its paws stay planted.
    const tokens =
      drawing.match(/[MLQCZ]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:e[-+]?\d+)?/gi) ??
      [];
    const bent = new Path2D();
    let i = 0;
    const pair = () => this.bend!(Number(tokens[i++]), Number(tokens[i++]));
    while (i < tokens.length) {
      const command = tokens[i++];
      if (command === "M") bent.moveTo(...pair());
      else if (command === "L") bent.lineTo(...pair());
      else if (command === "Q") bent.quadraticCurveTo(...pair(), ...pair());
      else if (command === "C")
        bent.bezierCurveTo(...pair(), ...pair(), ...pair());
      else if (command === "Z") bent.closePath();
    }
    this.finish(bent, fill, edge, width);
  }
}
