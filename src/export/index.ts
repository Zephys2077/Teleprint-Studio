import { drawSourceBand } from "./sourceBand";
import { collectionLeadIn } from "../art/collections";
import { resolveCodeHighlight, sceneHighlightColors, type CodeHighlightPreset } from "./codeHighlight";
import { normalizeCodeScrollHighlight, type CodeBandSettings, type CodeScrollHighlight } from "./codeScrollHighlight";
import { getPreset, getSourceBlocks, projectInkCue, renderArt } from "../art";
import type { SourceBlock } from "../art/model";
import { artworkBounds, normalizeArtworkFrame, type ArtworkFrame } from "../art/artworkFrame";
import { drawingTime } from "../art/timing";
import type { RevealStyle } from "../art/reveal";
import { inkInspectionFrame, inkRelease, type InkScore } from "../art/inkScore";
import { getExportMode } from "../mediaService";
export type { SourceBlock } from "../art/model";

export type Aspect = "portrait" | "square" | "landscape";
export type SourceMode = "follow" | "fixed";

export interface Soundtrack {
  file: Blob;
  trimStart: number;
  trimEnd: number;
  offset: number;
  loop: boolean;
}

export interface FrameConfig {
  artworkFrame?: ArtworkFrame;
  inkScore?: InkScore;
  projectTitle?: string;
  motionVersion?: 1 | 2;
  processingSpeed?: number;
  revealStyle?: RevealStyle;
  revealReverse?: boolean;
  glyphRamp?: string;
  colorOverrides?: string[];
  id: string;
  values: Record<string, number>;
  palette: number;
  seed: number;
  columns?: number;
  image?: HTMLImageElement | null;
  message?: string;
  aspect: Aspect;
  includeCode: boolean;
  split?: number;
  codeMode?: SourceMode;
  codeHighlight?: CodeHighlightPreset;
  codeScrollHighlight?: CodeScrollHighlight;
  codeBand?: CodeBandSettings;
  fixedBlock?: number;
  codeFontSize?: number;
  showStatus?: boolean;
  sourceRevision?: string;
  sourceBlocks?: SourceBlock[];
  duration: number;
  /** Full composition length when rendering a cut or proof. */
  projectDuration?: number;
  /** First project time to render, in seconds. A short proof may start at its playhead. */
  startTime?: number;
  fps: 30 | 60;
  audioAt?: (time: number) => number;
  valuesAt?: (time: number) => Record<string, number>;
  soundtrack?: Soundtrack | null;
}

export function getFrameSize(aspect: Aspect): [number, number] {
  if (aspect === "landscape") return [1920, 1080];
  if (aspect === "square") return [1080, 1080];
  return [1080, 1920];
}

export function exportFrameTime(config: Pick<FrameConfig, "startTime" | "fps">, frame: number) {
  const start = Math.max(0, config.startTime ?? 0);
  const firstFrame = Math.round(start * config.fps);
  // An aligned cut must evaluate the very same timestamp as that source frame.
  return Math.abs(start * config.fps - firstFrame) < 1e-7
    ? (firstFrame + frame) / config.fps
    : start + frame / config.fps;
}

function codePanelHeight(height: number, config: FrameConfig) {
  return config.includeCode ? Math.round(height * clamp(config.split ?? 1 / 3, 0.25, 0.45)) : 0;
}

export function getExportInkCues(config: FrameConfig, start: number, frameCount: number) {
  const score = config.inkScore;
  if (!score?.enabled || !score.cues.length) return [];
  const [width, height] = getFrameSize(config.aspect);
  const picture = artworkBounds(width, height - codePanelHeight(height, config), normalizeArtworkFrame(config.artworkFrame));
  const ordered = [...score.cues].sort((a, b) => a.time - b.time);
  return ordered.flatMap((cue, index) => {
    const frame = inkInspectionFrame(cue, start, config.fps, frameCount);
    const time = exportFrameTime({ startTime: start, fps: config.fps }, frame);
    const elapsed = time - cue.time;
    if (elapsed <= 0 || elapsed >= cue.hold + inkRelease) return [];
    const point = projectInkCue(cue, picture.width, picture.height, {
      ...config, time, values: config.valuesAt?.(time) ?? config.values,
    });
    const inFrame = point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1;
    return [{ id: cue.id, number: index + 1, frame, inFrame, underway: start > cue.time }];
  });
}

export function matchImageAspect(width: number, height: number): Aspect {
  // At these midpoints either adjacent frame contains the same area of picture.
  // Prefer the image's own orientation on an exact tie.
  if (4 * width <= 3 * height) return "portrait";
  if (3 * width >= 4 * height) return "landscape";
  return "square";
}

export function resolveSceneCodeHighlight(
  config: Pick<FrameConfig, "id" | "motionVersion" | "palette" | "colorOverrides" | "codeHighlight">,
) {
  if (config.codeHighlight !== "scene") return resolveCodeHighlight(config.codeHighlight);
  const { palettes } = getPreset(config.id, config.motionVersion);
  const index = clamp(Math.round(config.palette) || 0, 0, palettes.length - 1);
  return resolveCodeHighlight("scene", sceneHighlightColors(palettes[index].colors, config.colorOverrides));
}

const liveSources = new Map<string, SourceBlock[]>();
function sources(id: string) {
  if (!liveSources.has(id)) liveSources.set(id, getSourceBlocks(id));
  return liveSources.get(id)!;
}

function cueStart(
  id: string,
  block: SourceBlock,
  blocks: SourceBlock[],
  duration?: number,
  processingSpeed?: number,
) {
  // The first subject pass follows the opening construction clock. Later cues
  // accompany the scene's movement at their authored playback times.
  const leadIn = collectionLeadIn(id, duration);
  if (block === blocks[0] || (leadIn > 0 && block === blocks[1]) ||
      (id === "image" && block.symbol === "imageDrawing"))
    return block.at / drawingTime(1, duration, processingSpeed);
  return Math.max(0, block.at - leadIn);
}

export function resolveSourceBlock(
  id: string,
  time: number,
  mode: SourceMode = "follow",
  index = 0,
  blocks = sources(id),
  duration?: number,
  processingSpeed?: number,
): SourceBlock | undefined {
  if (mode === "fixed")
    return blocks[Math.max(0, Math.min(Math.trunc(index), blocks.length - 1))];
  // Frame timestamps and authored offsets can round to either side of the same instant.
  const inclusiveTime = time + 1e-9;
  let active: SourceBlock | undefined;
  let earliest: SourceBlock | undefined;
  for (const block of blocks) {
    if (!earliest || block.at < earliest.at) earliest = block;
    if (
      cueStart(id, block, blocks, duration, processingSpeed) <= inclusiveTime &&
      (!active || block.at >= active.at)
    )
      active = block;
  }
  return active ?? earliest;
}

// A content fingerprint identifies the archived excerpt collection across project reloads.
// Hash both Unicode bytes and cue metadata, not solely a human-readable revision label.
const revisions = new WeakMap<SourceBlock[], Map<string, string>>();
export function getSourceRevision(id: string, blocks = sources(id)): string {
  let byId = revisions.get(blocks);
  if (!byId) {
    byId = new Map();
    revisions.set(blocks, byId);
  }
  const cached = byId.get(id);
  if (cached) return cached;
  const entries = blocks.map((b) =>
    b.context
      ? [
          b.file,
          b.language,
          b.symbol,
          b.startLine,
          b.at,
          b.text,
          b.context.before,
          b.context.after,
        ]
      : [b.file, b.language, b.symbol, b.startLine, b.at, b.text],
  );
  const bytes = new TextEncoder().encode(JSON.stringify([id, entries]));
  let a = 0x811c9dc5,
    b = 0x9e3779b1;
  for (const value of bytes) {
    a = Math.imul(a ^ value, 0x01000193);
    b = Math.imul(b ^ (value + 1), 0x85ebca77);
    b ^= b >>> 13;
  }
  const hex = (v: number) => (v >>> 0).toString(16).padStart(8, "0");
  const revision = "src-" + hex(a) + hex(b);
  byId.set(id, revision);
  return revision;
}

const artPanels = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
const mono = 'Consolas, "Liberation Mono", monospace';
const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(n, hi));

export function composeFrame(
  canvas: HTMLCanvasElement,
  config: FrameConfig,
  time: number,
): void {
  const { width, height } = canvas;
  if (width < 1 || height < 1) return;
  const installedBlocks = getSourceBlocks(config.id, config.motionVersion, config.revealStyle);
  const blocks = config.sourceBlocks ?? installedBlocks;
  const revision = getSourceRevision(config.id, blocks);
  if (
    config.includeCode &&
    (blocks.length === 0 ||
      (config.sourceRevision && config.sourceRevision !== revision))
  ) {
    throw new Error(
      "This source revision is unavailable. Relink the saved source or choose Art only.",
    );
  }
  if (config.includeCode && revision !== getSourceRevision(config.id, installedBlocks)) {
    throw new Error(
      "The saved source belongs to an earlier renderer. Restore its matching app build, use the current source or choose Art only.",
    );
  }
  const panelHeight = codePanelHeight(height, config);
  const artHeight = height - panelHeight;
  let panel = artPanels.get(canvas);
  if (!panel) {
    panel = document.createElement("canvas");
    artPanels.set(canvas, panel);
  }
  if (panel.width !== width) panel.width = width;
  if (panel.height !== artHeight) panel.height = artHeight;
  renderArt(panel, {
    id: config.id,
    artworkFrame: config.artworkFrame,
    motionVersion: config.motionVersion,
    time,
    duration: config.projectDuration ?? config.duration,
    inkScore: config.inkScore,
    processingSpeed: config.processingSpeed,
    revealStyle: config.revealStyle,
    revealReverse: config.revealReverse,
    values: config.valuesAt?.(time) ?? config.values,
    palette: config.palette,
    seed: config.seed,
    columns: config.columns,
    colorOverrides: config.colorOverrides,
    glyphRamp: config.glyphRamp,
    audio: config.audioAt?.(time),
    image: config.image,
    message: config.message,
  });
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("The browser cannot create a composition canvas.");
  ctx.drawImage(panel, 0, 0, width, artHeight);
  if (config.showStatus) {
    const picture = artworkBounds(width, artHeight, normalizeArtworkFrame(config.artworkFrame));
    const scale = picture.width / 1080;
    ctx.save();
    ctx.textBaseline = "bottom";
    ctx.font = 18 * scale + "px " + mono;
    const stamp = config.id.replace(/([a-z])([A-Z])/g, "$1 $2").toUpperCase() + "   " + time.toFixed(2) + " s";
    const x = picture.left + 23 * scale,
      bottom = picture.top + picture.height - 18 * scale;
    ctx.fillStyle = "rgba(7,9,9,.70)";
    ctx.fillRect(
      x - 5 * scale,
      bottom - 22 * scale,
      ctx.measureText(stamp).width + 10 * scale,
      26 * scale,
    );
    ctx.fillStyle = "#cbd3c9";
    ctx.fillText(stamp, x, bottom);
    ctx.restore();
  }
  if (!panelHeight) return;
  const duration = config.projectDuration ?? config.duration;
  const block = resolveSourceBlock(
    config.id,
    time,
    config.codeMode,
    config.fixedBlock,
    blocks,
    duration,
    config.processingSpeed,
  );
  if (!block) return;
  const fontSize = clamp(config.codeFontSize ?? 30, 16, 48);
  const follow = config.codeMode !== "fixed";
  drawSourceBand(
    canvas,
    ctx,
    artHeight,
    block,
    fontSize,
    follow,
    follow
      ? Math.max(0, time - cueStart(config.id, block, blocks, duration, config.processingSpeed))
      : Math.max(0, time),
    resolveSceneCodeHighlight(config),
    normalizeCodeScrollHighlight(config.codeScrollHighlight),
    config.codeBand,
    config.projectTitle,
  );
}

function pngFrame(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error("The browser could not encode this PNG.")),
      "image/png",
    );
  });
}

function outputCanvas(config: FrameConfig) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = getFrameSize(config.aspect);
  return canvas;
}

export async function exportPNG(
  config: FrameConfig,
  time: number,
): Promise<Blob> {
  const canvas = outputCanvas(config);
  composeFrame(canvas, config, time);
  return pngFrame(canvas);
}

async function check(response: Response) {
  if (response.ok) return response;
  const detail = (await response.json().catch(() => ({}))) as {
    error?: string;
  };
  throw new Error(
    detail.error ||
      "The local media service returned HTTP " + response.status + ".",
  );
}

export async function exportMP4(
  config: FrameConfig,
  onProgress: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  signal?.throwIfAborted();
  if (!Number.isFinite(config.duration) || config.duration <= 0)
    throw new Error("Set a positive export duration.");
  if (await getExportMode() === "browser") {
    signal?.throwIfAborted();
    const { exportBrowserMP4 } = await import("./browserEncoder");
    return exportBrowserMP4(config, onProgress, signal);
  }
  signal?.throwIfAborted();
  const audio = config.soundtrack;
  const startTime = Math.max(0, config.startTime ?? 0);
  const canvas = outputCanvas(config);
  // Validate the saved source revision before opening a media job.
  composeFrame(canvas, config, exportFrameTime(config, 0));
  const started = await check(
    await fetch("/api/exports", {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        aspect: config.aspect,
        fps: config.fps,
        duration: config.duration,
        audio: audio
          ? {
              trimStart: audio.trimStart,
              trimEnd: audio.trimEnd,
              offset: audio.offset - startTime,
              loop: audio.loop,
            }
          : undefined,
      }),
    }),
  );
  const { id, frameCount } = (await started.json()) as {
    id: string;
    frameCount: number;
  };
  const path = "/api/exports/" + encodeURIComponent(id);
  let finished = false;
  try {
    onProgress(0);
    if (audio)
      await check(
        await fetch(path + "/audio", {
          method: "POST",
          signal,
          body: audio.file,
        }),
      );
    for (let frame = 0; frame < frameCount; frame++) {
      signal?.throwIfAborted();
      if (frame !== 0)
        composeFrame(canvas, config, exportFrameTime(config, frame));
      const png = await pngFrame(canvas);
      await check(
        await fetch(path + "/frames/" + frame, {
          method: "POST",
          signal,
          body: png,
        }),
      );
      onProgress(((frame + 1) / frameCount) * 0.96);
    }
    const response = await check(
      await fetch(path + "/finish", { method: "POST", signal }),
    );
    const file = await response.blob();
    finished = true;
    onProgress(1);
    return file;
  } finally {
    if (!finished) await fetch(path, { method: "DELETE" }).catch(() => {});
    canvas.width = 1;
    canvas.height = 1;
  }
}
