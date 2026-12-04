import { drawMakerName, makerWidth } from "./frameWordmark";

type CardFinish = "mount" | "etching" | "lunar";
type Context = CanvasRenderingContext2D;
type Edges = { left: number; top: number; right: number; bottom: number };

const inks = {
  mount: {
    outside: "#1b222b", body: "#dfdfd4", edge: "#abae9f", panel: "#cdd1c5",
    groove: "#909a8f", ink: "#263831", accent: "#c85b46", well: "#263139",
  },
  etching: {
    outside: "#191b22", body: "#453b3b", edge: "#a7856d", panel: "#3b3537",
    groove: "#796865", ink: "#f0d2ae", accent: "#e4a16d", well: "#25262c",
  },
  lunar: {
    outside: "#101820", body: "#30414b", edge: "#81949b", panel: "#283941",
    groove: "#5d737b", ink: "#e2ebe4", accent: "#a3dccb", well: "#1b2932",
  },
};

function stock(ctx: Context, w: number, h: number, right: number, finish: CardFinish) {
  const color = inks[finish];
  const inset = 2.4;
  const key = right - 40;
  const shoulder = h * .77;

  ctx.fillStyle = color.outside;
  ctx.fillRect(0, 0, w, h);
  ctx.beginPath();
  ctx.moveTo(inset, 13);
  ctx.lineTo(13, inset);
  ctx.lineTo(key, inset);
  ctx.lineTo(key + 2.4, inset + 4);
  ctx.lineTo(key + 18, inset + 4);
  ctx.lineTo(key + 20.4, inset);
  ctx.lineTo(w - 9, inset);
  ctx.lineTo(w - inset, 9);
  ctx.lineTo(w - inset, shoulder);
  ctx.lineTo(w - inset - 3.7, shoulder + 2.2);
  ctx.lineTo(w - inset - 3.7, shoulder + 13);
  ctx.lineTo(w - inset, shoulder + 15.2);
  ctx.lineTo(w - inset, h - 15);
  ctx.quadraticCurveTo(w - inset, h - inset, w - 15, h - inset);
  ctx.lineTo(10, h - inset);
  ctx.quadraticCurveTo(inset, h - inset, inset, h - 10);
  ctx.closePath();
  ctx.fillStyle = color.body;
  ctx.fill();
  ctx.strokeStyle = color.edge;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function trace(ctx: Context, points: ReadonlyArray<readonly [number, number]>) {
  ctx.beginPath();
  const [start, ...rest] = points;
  ctx.moveTo(start[0], start[1]);
  for (const [x, y] of rest) ctx.lineTo(x, y);
  ctx.stroke();
}

function contacts(ctx: Context, x: number, y: number, radius: number, gap: number) {
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x + gap * i, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function register(ctx: Context, { left, top, right }: Edges, finish: CardFinish) {
  const color = inks[finish];
  const y = top * .54;
  ctx.strokeStyle = color.groove;
  ctx.lineWidth = .8;
  trace(ctx, [[left + 43, y], [right - 42, y], [right - 39, y + 3], [right - 26, y + 3]]);

  ctx.fillStyle = color.accent;
  ctx.beginPath();
  ctx.moveTo(left, y + 3);
  ctx.lineTo(left + 5.4, y - 3);
  ctx.lineTo(left + 39, y - 3);
  ctx.lineTo(left + 33.6, y + 3);
  ctx.closePath();
  ctx.fill();
  if (finish === "etching") {
    ctx.strokeStyle = color.body;
    ctx.lineWidth = 1.8;
    for (const offset of [12, 18]) {
      trace(ctx, [[left + offset, y + 4], [left + offset + 7, y - 4]]);
    }
  }
  ctx.fillStyle = color.ink;
  contacts(ctx, right - 16, y + 3, 1.25, 7.2);
}

function edgeGrip(ctx: Context, w: number, h: number, right: number, finish: CardFinish) {
  const color = inks[finish];
  const middle = right + (w - right) * .49;
  const top = h * .24;
  ctx.fillStyle = color.panel;
  ctx.fillRect(middle - 4.7, top - 3.2, 9.4, 23.7);
  ctx.fillStyle = color.groove;
  for (let row = 0; row < 6; row++) {
    for (let column = 0; column < 2; column++) {
      ctx.beginPath();
      ctx.arc(middle + (column - .5) * 3.4, top + row * 3.4, .72, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Each finish uses a different punched symbol at the end of the maker's rail.
function finishDie(ctx: Context, x: number, y: number, finish: CardFinish) {
  const color = inks[finish];
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color.ink;
  ctx.fillStyle = color.accent;
  ctx.lineWidth = 1.35;
  if (finish === "mount") {
    trace(ctx, [[-13, -4.2], [-4, -4.2], [-7, .1], [-11, .1]]);
    trace(ctx, [[-14, 4.2], [-5, 4.2], [-2.2, .1], [1.8, .1]]);
    ctx.fillRect(-1.5, -4.2, 3.2, 1.65);
  } else if (finish === "etching") {
    for (const dy of [-3.6, 0, 3.6]) {
      trace(ctx, [[-14, dy + 2.6], [-9, dy + 2.6], [-4, dy - 2.6], [1, dy - 2.6]]);
    }
  } else {
    ctx.beginPath();
    ctx.arc(-6, 0, 4.7, 0, Math.PI * 2);
    ctx.stroke();
    trace(ctx, [[-15, 2.3], [3, -2.3]]);
    ctx.beginPath();
    ctx.arc(.7, -1.7, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCardShell(
  ctx: Context, w: number, h: number, aperture: Edges, finish: CardFinish, compact: boolean,
) {
  const color = inks[finish];
  const { left, top, right, bottom } = aperture;
  stock(ctx, w, h, right, finish);
  register(ctx, aperture, finish);
  edgeGrip(ctx, w, h, right, finish);

  // The recess is outside the native, uncut rectangle of film.
  ctx.fillStyle = color.well;
  ctx.fillRect(left - 2.25, top - 2.25, right - left + 4.5, bottom - top + 4.5);
  ctx.strokeStyle = color.groove;
  ctx.lineWidth = .9;
  trace(ctx, [[left - 5.1, top + 15], [left - 5.1, top - 1], [left - 1, top - 5.1], [left + 21, top - 5.1]]);
  trace(ctx, [[right - 21, bottom + 5.1], [right + 1, bottom + 5.1], [right + 5.1, bottom + 1], [right + 5.1, bottom - 15]]);

  const band = h - bottom;
  const railY = bottom + band * .53;
  ctx.strokeStyle = color.groove;
  ctx.lineWidth = .85;
  const scale = Math.min(.83, band * .031);
  let start = left;
  if (!compact) {
    ctx.fillStyle = color.ink;
    drawMakerName(ctx, left, railY + 5.4 * scale, scale);
    start = left + makerWidth * scale + 10;
  }
  trace(ctx, [[start, railY + .5], [right - 27, railY + .5]]);
  finishDie(ctx, right - 1, railY, finish);
}
