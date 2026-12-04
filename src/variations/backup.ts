import { getPreset, presets } from "../art/presets";
import { sceneMotionVersion } from "../art/collections";
import type { Preset } from "../art/model";
import { processingSpeedRange } from "../art/timing";
import { isInkScore, normalizeInkScore } from "../art/inkScore";
import { revealStyles } from "../art/reveal";
import { artworkFrames } from "../art/artworkFrame";
import { normalizeCodeHighlight } from "../export/codeHighlight";
import { normalizeCodeBand, normalizeCodeScrollHighlight } from "../export/codeScrollHighlight";
import {
  features,
  initialSettings,
  routeOf,
  type AudioSettings,
  type AudioSnapshot,
} from "../audio/model";
import { download, type SceneEdit } from "../project";
import type { SavedVariation } from "./library";
import { isSavedFilmRange } from "../filmRange";

const format = "glyph-studio/variation-library";
const guid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const hexHash = /^[a-f0-9]{64}$/i;
const invalid = () =>
  new Error(
    "The backup contains an invalid variation. Your library has been kept intact.",
  );
function check(condition: unknown): asserts condition {
  if (!condition) throw invalid();
}
function record(input: unknown): Record<string, unknown> {
  check(input && typeof input === "object" && !Array.isArray(input));
  return input as Record<string, unknown>;
}
function text(input: unknown, limit: number) {
  check(typeof input === "string" && input.length <= limit);
  return input;
}
function number(input: unknown, min: number, max: number) {
  check(
    typeof input === "number" &&
      Number.isFinite(input) &&
      input >= min &&
      input <= max,
  );
  return input;
}
function integer(input: unknown, min: number, max: number) {
  const value = number(input, min, max);
  check(Number.isInteger(value));
  return value;
}
function flag(input: unknown) {
  check(typeof input === "boolean");
  return input;
}
function choice<T extends string | number>(
  input: unknown,
  choices: readonly T[],
): T {
  check(choices.includes(input as T));
  return input as T;
}
function presetFor(input: unknown, motionVersion: 1 | 2) {
  const preset = presets.find((item) => item.id === input);
  check(preset);
  return getPreset(preset.id, motionVersion);
}
function controlValues(input: unknown, preset: Preset) {
  const values = record(input);
  const validated = Object.fromEntries(
    preset.controls.map((control) => [
      control.key,
      number(values[control.key] ?? control.default, control.min, control.max),
    ]),
  );
  if (preset.id === "image") {
    for (const key of ["focusX", "focusY"] as const) {
      if (values[key] !== undefined) validated[key] = number(values[key], 0, 100);
    }
    if (values.cameraFixed !== undefined) validated.cameraFixed = integer(values.cameraFixed, 0, 1);
    if (values.focusPlaced !== undefined) validated.focusPlaced = integer(values.focusPlaced, 0, 1);
  }
  return validated;
}
function sceneEdit(input: unknown, preset: Preset, motionVersion: 1 | 2): SceneEdit {
  const e = record(input);
  const controls = preset.controls.map((control) => control.key);
  const palette = integer(e.palette, 0, preset.palettes.length - 1);
  check(Array.isArray(e.locked));
  const edit: SceneEdit = {
    motionVersion,
    palette,
    revealStyle: e.revealStyle === undefined ? "authored" : choice(e.revealStyle, revealStyles),
    revealReverse: e.revealReverse === undefined ? false : flag(e.revealReverse),
    processingSpeed:
      e.processingSpeed === undefined
        ? processingSpeedRange.default
        : number(e.processingSpeed, processingSpeedRange.min, processingSpeedRange.max),
    seed: integer(e.seed, 0, 99999),
    columns: integer(e.columns, 45, Math.max(170, preset.columns)),
    fixedBlock: integer(e.fixedBlock, 0, 10000),
    revision: text(e.revision, 80),
    locked: e.locked.map((key) => choice(key, controls)),
    message: text(e.message, 100),
    values: controlValues(e.values, preset),
  };
  check(/^src-[\da-f]{16}$/i.test(edit.revision));
  if (e.inkScore !== undefined) {
    check(isInkScore(e.inkScore));
    edit.inkScore = normalizeInkScore(e.inkScore);
  }
  if (e.filmRange !== undefined) {
    check(isSavedFilmRange(e.filmRange));
    const { fps, startFrame, endFrame } = e.filmRange;
    edit.filmRange = { fps, startFrame, endFrame };
  }
  if (e.build !== undefined) {
    edit.build = text(e.build, 64);
    check(!edit.build || hexHash.test(edit.build));
  }
  if (e.glyphRamp !== undefined) {
    edit.glyphRamp = text(e.glyphRamp, 82);
    check(/^[ -~]*$/.test(edit.glyphRamp));
  }
  if (e.colorOverrides !== undefined) {
    check(
      Array.isArray(e.colorOverrides) &&
        e.colorOverrides.length === preset.palettes[palette].colors.length,
    );
    edit.colorOverrides = e.colorOverrides.map((item) => {
      const color = text(item, 7);
      check(/^#[a-f0-9]{6}$/i.test(color));
      return color;
    });
  }
  return edit;
}
function composition(
  input: unknown,
): NonNullable<SavedVariation["composition"]> {
  const c = record(input);
  const result: NonNullable<SavedVariation["composition"]> = {};
  if (c.aspect !== undefined)
    result.aspect = choice(c.aspect, [
      "portrait",
      "square",
      "landscape",
    ] as const);
  if (c.includeCode !== undefined) result.includeCode = flag(c.includeCode);
  if (c.artworkFrame !== undefined)
    result.artworkFrame = choice(c.artworkFrame, artworkFrames);
  if (c.codeMode !== undefined)
    result.codeMode = choice(c.codeMode, ["follow", "fixed"] as const);
  if (c.codeHighlight !== undefined) {
    const highlight = normalizeCodeHighlight(c.codeHighlight);
    check(c.codeHighlight === highlight);
    result.codeHighlight = highlight;
  }
  if (c.codeScrollHighlight !== undefined) {
    const motion = normalizeCodeScrollHighlight(c.codeScrollHighlight);
    check(c.codeScrollHighlight === motion);
    result.codeScrollHighlight = motion;
  }
  if (c.codeBand !== undefined) {
    const input = record(c.codeBand);
    const band = normalizeCodeBand(input);
    check(input.lines === band.lines && input.strength === band.strength);
    check(input.speed === undefined || input.speed === band.speed);
    check(input.treatment === band.treatment);
    check(typeof input.color === "string" && input.color.toLowerCase() === band.color);
    result.codeBand = band;
  }
  if (c.codeFontSize !== undefined)
    result.codeFontSize = number(c.codeFontSize, 18, 42);
  if (c.split !== undefined) result.split = number(c.split, 0.25, 0.45);
  if (c.showStatus !== undefined) result.showStatus = flag(c.showStatus);
  if (c.duration !== undefined) result.duration = number(c.duration, 1, 120);
  if (c.fps !== undefined) result.fps = choice(c.fps, [30, 60] as const);
  return result;
}
function route(input: unknown) {
  const r = record(input);
  return {
    enabled: flag(r.enabled),
    feature: choice(r.feature, ["auto", ...features] as const),
    target: text(r.target, 80),
    depth: number(r.depth, 0, 1),
    sensitivity: number(r.sensitivity, 0.1, 4),
    attack: number(r.attack, 0, 1),
    release: number(r.release, 0.01, 2),
    threshold: number(r.threshold, 0, 0.95),
    invert: flag(r.invert),
  };
}
function audioSnapshot(input: unknown): AudioSnapshot {
  const audio = record(input);
  const s = { ...initialSettings, ...record(audio.settings) };
  const settings: AudioSettings = {
    ...route(s),
    trimStart: number(s.trimStart, 0, 86400),
    trimEnd: number(s.trimEnd, 0, 86400),
    offset: number(s.offset, -86400, 86400),
    loop: flag(s.loop),
    includeSound: flag(s.includeSound),
  };
  check(Array.isArray(audio.markers));
  const result: AudioSnapshot = {
    settings,
    markers: audio.markers.map((m) => number(m, 0, 120)),
    track: null,
  };
  if (audio.track !== null) {
    const t = record(audio.track);
    const name = text(t.name, 512);
    const hash = text(t.hash, 64);
    check(name.trim() && !/[\\/]/.test(name) && hexHash.test(hash));
    // Only the built-in example needs a stable path. Custom tracks match by hash.
    result.track = {
      name,
      hash,
      id: t.id === "example/tidal-drift.wav" ? t.id : name,
    };
  }
  if (audio.routes !== undefined) {
    result.routes = Object.fromEntries(
      Object.entries(record(audio.routes)).map(([scene, settings]) => [
        presetFor(scene, 2).id,
        route({ ...routeOf(initialSettings), ...record(settings) }),
      ]),
    );
  }
  return result;
}

function variation(input: unknown): SavedVariation {
  const v = record(input);
  const rawEdit = record(v.edit);
  const motionVersion = rawEdit.motionVersion === undefined ? 1 : choice(rawEdit.motionVersion, [1, 2] as const);
  const preset = presetFor(v.scene, motionVersion);
  const key = text(v.key, 36);
  const name = text(v.name, 60);
  check(guid.test(key) && name.trim());
  const item: SavedVariation = {
    key,
    name,
    scene: preset.id,
    edit: sceneEdit(rawEdit, preset, sceneMotionVersion(preset.id, motionVersion)),
  };
  if (v.composition !== undefined)
    item.composition = composition(v.composition);
  if (v.projectTitle !== undefined) {
    const title = text(v.projectTitle, 512).trim();
    check(title.length > 0);
    item.projectTitle = title;
    if (v.presetTitle !== undefined) item.presetTitle = flag(v.presetTitle);
  }
  if (v.audio !== undefined) item.audio = audioSnapshot(v.audio);
  if (v.position !== undefined) item.position = number(v.position, 0, 120);
  if (v.preview !== undefined) {
    const preview = record(v.preview);
    item.preview = {
      audio: number(preview.audio, -1, 1),
      values: controlValues(preview.values, preset),
    };
  }
  if (preset.id === "image") {
    const image = text(v.imageData, 16 * 1024 * 1024);
    check(
      image.startsWith("data:image/png;base64,iVBORw0KGgo") &&
        /^[A-Za-z0-9+/]+=*$/.test(image.slice(22)),
    );
    // Bound decoded memory before passing imported PNG data to the browser.
    const header = atob(image.slice(22, 54));
    const bytes = Uint8Array.from(header, (char) => char.charCodeAt(0));
    const view = new DataView(bytes.buffer);
    check(header.slice(12, 16) === "IHDR");
    integer(view.getUint32(16), 1, 1600);
    integer(view.getUint32(20), 1, 1600);
    item.imageData = image;
  }
  return item;
}

export function downloadBackup(items: SavedVariation[]) {
  const version = items.some(item => item.edit.inkScore !== undefined) ? 4
    : items.some(item => item.edit.filmRange) ? 3 : 2;
  const blob = new Blob(
    [JSON.stringify({ format, version, variations: items.map(variation) })],
    { type: "application/json" },
  );
  download(
    blob,
    "teleprint-variations-" + new Date().toISOString().slice(0, 10) + ".json",
  );
}

export async function readBackup(file: File) {
  let input: unknown;
  try {
    input = JSON.parse(await file.text());
  } catch {
    throw new Error(
      "This file could not be read as a Teleprint Studio JSON backup.",
    );
  }
  const data = record(input);
  if (data.format !== format)
    throw new Error("Choose a studio variation backup.");
  if (typeof data.version !== "number" || ![1, 2, 3, 4].includes(data.version))
    throw new Error(
      "This backup version is unsupported by this edition of Teleprint Studio.",
    );
  check(Array.isArray(data.variations));
  const items = data.variations.map(variation);
  // Finish validating every image before writing anything to the library.
  for (const item of items) {
    if (!item.imageData) continue;
    const image = new Image();
    image.src = item.imageData;
    try {
      await image.decode();
    } catch {
      throw new Error(
        "A custom image in this backup could not be decoded. Your library has been kept intact.",
      );
    }
  }
  return items;
}
