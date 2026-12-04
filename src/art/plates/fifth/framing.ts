import { clamp } from "../../grid";
import type { PaintingId } from "./paintings";

type Shot = readonly [cx: number, cy: number, width: number];
// The wide shot establishes the space. A vertical print can carry a second,
// closer impression of the hands, material or small object doing the moving.
const framing: Record<PaintingId, { main: Shot; detail: Shot }> = {
  side: { main: [481, 250, 850], detail: [338, 373, 389] },
  portraits: { main: [480, 250, 790], detail: [320, 385, 285] },
  along: { main: [478, 256, 680], detail: [521, 185, 355] },
  signal: { main: [525, 244, 684], detail: [465, 246, 257] },
  hem: { main: [506, 260, 697], detail: [520, 379, 307] },
  sleeve: { main: [482, 220, 844], detail: [480, 346, 260] },
  sunpatch: { main: [446, 282, 724], detail: [659, 399, 168] },
  paper: { main: [501, 300, 590], detail: [447, 200, 165] },
  spool: { main: [459, 313, 850], detail: [465, 372, 228] },
  orange: { main: [518, 319, 796], detail: [693, 410, 182] },
  snow: { main: [485, 257, 535], detail: [552, 322, 208] },
  basin: { main: [472, 288, 715], detail: [642, 308, 220] },
};

type Bounds = readonly [x: number, y: number, width: number, height: number];
export interface PlatePanel {
  source: Bounds;
  destination: Bounds;
}

export const scenePaintings: Record<string, PaintingId | undefined> = {
  sideB: "side",
  twoPortraits: "portraits",
  alongside: "along",
  signalDelay: "signal",
  blueHem: "hem",
  pearlButton: "sleeve",
  sunPatch: "sunpatch",
  paperHouse: "paper",
  blueSpool: "spool",
  orangeCourt: "orange",
  snowLace: "snow",
  moonBasin: "basin",
};

export function platePanels(
  id: PaintingId,
  w: number,
  h: number,
  aspect: number,
): PlatePanel[] {
  const { main, detail } = framing[id];
  const panel = (
    shot: Shot,
    requestedWidth: number,
    x: number,
    y: number,
    width: number,
    height: number,
  ): PlatePanel => {
    const windowAspect = (aspect * (width / w)) / (height / h);
    const sw = Math.min(960, requestedWidth, 540 * windowAspect),
      sh = sw / windowAspect;
    return {
      source: [
        clamp(shot[0] - sw / 2, 0, 960 - sw),
        clamp(shot[1] - sh / 2, 0, 540 - sh),
        sw,
        sh,
      ],
      destination: [x, y, width, height],
    };
  };
  if (aspect > 2.45 && w > 4) {
    const left = Math.max(
      1,
      Math.min(w - 3, Math.round(w * Math.min(0.67, 1.84 / aspect))),
    );
    return [
      panel(main, 960, 0, 0, left, h),
      panel(detail, detail[2], left + 2, 0, w - left - 2, h),
    ];
  }
  const single = Math.min(960, 540 * aspect);
  if (single >= main[2] * 0.91 || h < 5)
    return [panel(main, Math.max(main[2], single), 0, 0, w, h)];
  const top = Math.max(
    1,
    Math.min(h - 3, Math.round(h * Math.min(0.66, aspect / (main[2] / 540)))),
  );
  const detailShot: Shot =
    id === "portraits" && aspect > 0.85 ? [320, 365, 395] : detail;
  return [
    panel(main, main[2], 0, 0, w, top),
    panel(detailShot, detailShot[2], 0, top + 2, w, h - top - 2),
  ];
}

// The same crop maps a glyph back onto the painted page during the opening.
// Matching marks therefore reach e.g. a paw and its enlarged detail together.
export function onPaintedPlate(
  id: PaintingId,
  w: number,
  h: number,
  aspect: number,
  field: (u: number, v: number) => number,
) {
  const transforms = platePanels(id, w, h, aspect).map(
    ({ source: [sx, sy, sw, sh], destination: [x, y, width, height] }) => ({
      x: x / w,
      y: y / h,
      right: (x + width) / w,
      bottom: (y + height) / h,
      dx: (sw * w) / (width * 960),
      dy: (sh * h) / (height * 540),
      ox: (sx - (sw * x) / width) / 960,
      oy: (sy - (sh * y) / height) / 540,
    }),
  );
  return (_x: number, _y: number, u: number, v: number) => {
    for (const p of transforms) {
      if (u >= p.x && v >= p.y && u < p.right && v < p.bottom)
        return field(p.ox + p.dx * u, p.oy + p.dy * v);
    }
    return 1;
  };
}
