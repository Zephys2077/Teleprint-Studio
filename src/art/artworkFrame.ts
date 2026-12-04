import { drawCardShell } from "./frameEngraving";

export const artworkFrames = ["bleed", "mount", "etching", "lunar"] as const;
export type ArtworkFrame = (typeof artworkFrames)[number];
type MountedFrame = Exclude<ArtworkFrame, "bleed">;

export const frameTitles: Record<ArtworkFrame, string> = {
  bleed: "Full bleed",
  mount: "Archive card",
  etching: "Copper relay",
  lunar: "Lunar survey",
};

export function normalizeArtworkFrame(value: unknown): ArtworkFrame {
  return artworkFrames.find(frame => frame === value) ?? "bleed";
}

const printSurfaces = new WeakMap<HTMLCanvasElement, {
  plate: HTMLCanvasElement;
  shell: HTMLCanvasElement;
  finish?: MountedFrame;
  compact?: boolean;
}>();

export function artworkBounds(width: number, height: number, frame: ArtworkFrame) {
  if (frame === "bleed") return { left: 0, top: 0, width, height };
  const scale = frame === "mount" ? .875 : frame === "etching" ? .86 : .84;
  const plateWidth = Math.max(1, Math.round(width * scale));
  const plateHeight = Math.max(1, Math.round(height * scale));
  const left = Math.round((width - plateWidth) / 2);
  const top = Math.round((height - plateHeight) * (frame === "mount" ? .43 : .5));
  return { left, top, width: plateWidth, height: plateHeight };
}

function paintShell(canvas: HTMLCanvasElement, frame: MountedFrame, compact: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("The browser cannot create an artwork canvas.");
  const { width, height } = canvas;
  const box = artworkBounds(width, height, frame);
  const unit = Math.min(width, height) / 400;
  ctx.save();
  ctx.scale(unit, unit);
  drawCardShell(ctx, width / unit, height / unit, {
    left: box.left / unit,
    top: box.top / unit,
    right: (box.left + box.width) / unit,
    bottom: (box.top + box.height) / unit,
  }, frame, compact);
  ctx.restore();
}

const coverBackgrounds = new Map<string, string>();

/** A catalogue card carries its own maker name outside the preview window. */
export function frameCoverBackground(frame: ArtworkFrame | undefined, format: "gallery" | "strip") {
  if (!frame || frame === "bleed") return undefined;
  const key = frame + "/" + format;
  const cached = coverBackgrounds.get(key);
  if (cached) return cached;
  const sample = document.createElement("canvas");
  sample.width = 480;
  sample.height = format === "strip" ? 250 : 390;
  paintShell(sample, frame, true);
  const background = "url(" + sample.toDataURL() + ")";
  coverBackgrounds.set(key, background);
  return background;
}

/** Render the film at the exact aperture resolution. The surrounding hardware is a cached still. */
export function drawMountedPrint(
  canvas: HTMLCanvasElement,
  draw: (surface: HTMLCanvasElement) => void,
  frame: MountedFrame = "mount",
  compact = false,
): void {
  const { width, height } = canvas;
  if (width < 1 || height < 1) return;
  const opening = artworkBounds(width, height, frame);
  let surfaces = printSurfaces.get(canvas);
  if (!surfaces) {
    surfaces = { plate: document.createElement("canvas"), shell: document.createElement("canvas") };
    printSurfaces.set(canvas, surfaces);
  }
  const { plate, shell } = surfaces;
  if (plate.width !== opening.width) plate.width = opening.width;
  if (plate.height !== opening.height) plate.height = opening.height;
  draw(plate);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("The browser cannot create an artwork canvas.");
  if (surfaces.finish !== frame || surfaces.compact !== compact || shell.width !== width || shell.height !== height) {
    if (shell.width !== width) shell.width = width;
    if (shell.height !== height) shell.height = height;
    paintShell(shell, frame, compact);
    surfaces.finish = frame;
    surfaces.compact = compact;
  }
  ctx.drawImage(shell, 0, 0);
  ctx.drawImage(plate, opening.left, opening.top);
}
