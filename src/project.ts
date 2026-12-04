import { getPreset } from "./art";
import { getSourceBlocks } from "./art";
import { getSourceRevision } from "./export";
import { normalizeCodeHighlight, type CodeHighlightPreset } from "./export/codeHighlight";
import {
  defaultCodeBand,
  normalizeCodeBand,
  normalizeCodeScrollHighlight,
  type CodeBandSettings,
  type CodeScrollHighlight,
} from "./export/codeScrollHighlight";
import { processingSpeedRange } from "./art/timing";
import { normalizeRevealStyle, type RevealStyle } from "./art/reveal";
import { normalizeArtworkFrame, type ArtworkFrame } from "./art/artworkFrame";
import { sceneMotionVersion } from "./art/collections";
import type { SavedFilmRange } from "./filmRange";
import { normalizeInkScore, type InkScore } from "./art/inkScore";
export type Aspect = "portrait" | "square" | "landscape";
export type Blocks = ReturnType<typeof getSourceBlocks>;
export const runningBuild =
  document.querySelector<HTMLMetaElement>('meta[name="glyph-build"]')
    ?.content ?? "";
export function readPlayhead(max: number) {
  try {
    const data = localStorage.getItem("glyph-studio-position");
    const t = data === null ? 7.5 : Number(data);
    return Math.max(0, Math.min(max, Number.isFinite(t) ? t : 7.5));
  } catch {
    return Math.min(max, 7.5);
  }
}
export interface SceneEdit {
  filmRange?: SavedFilmRange;
  inkScore?: InkScore;
  motionVersion?: 1 | 2;
  processingSpeed?: number;
  revealStyle?: RevealStyle;
  revealReverse?: boolean;
  glyphRamp?: string;
  colorOverrides?: string[];
  build?: string;
  values: Record<string, number>;
  palette: number;
  seed: number;
  columns: number;
  message: string;
  locked: string[];
  revision: string;
  fixedBlock: number;
}
export interface Project {
  artworkFrame: ArtworkFrame;
  build?: string;
  name: string;
  presetTitle?: boolean;
  id: string;
  scenes: Record<string, SceneEdit>;
  aspect: Aspect;
  includeCode: boolean;
  codeMode: "fixed" | "follow";
  codeHighlight: CodeHighlightPreset;
  codeScrollHighlight: CodeScrollHighlight;
  codeBand: CodeBandSettings;
  split: number;
  codeFontSize: number;
  showStatus: boolean;
  duration: number;
  fps: 30 | 60;
  imageData?: string;
}
export interface Variation {
  imageData?: string;
  key: string;
  scene: string;
  name: string;
  edit: SceneEdit;
}
const previousTitles: Record<string, string> = {
  capybara: "Capybara bath",
  jellyfish: "Jellyfish study",
  aurora: "Aurora lake",
  rose: "Rose dedication",
  eclipse: "Solar eclipse",
  koi: "Koi pond",
  moth: "Moth at a lamp",
  tram: "Night tram",
  castle: "Blackthorn Keep",
  knight: "Vigil of Ash",
  whale: "The Sounding",
  orrery: "The Brass Ephemeris",
  heron: "The Reed Blind",
  kiln: "The Night Kiln",
  nautilus: "Nautilus in Section",
  sail: "Last Lightship",
  image: "Image study",
  iris: "Iris",
};

export function restoreTitle(id: string, name: string, followsPreset?: boolean) {
  const title = getPreset(id).name;
  const presetTitle = followsPreset ?? (name === title || name === previousTitles[id] ||
    (id === "jellyfish" && name === "Ribbon jellyfish"));
  return { name: presetTitle ? title : name, presetTitle };
}

export function restoreInks(id: string, edit: SceneEdit): SceneEdit {
  const { palettes } = getPreset(id, edit.motionVersion ?? 1);
  if (!Number.isInteger(edit.palette) || !palettes[edit.palette]) {
    return { ...edit, palette: 0, colorOverrides: undefined };
  }
  if (edit.colorOverrides === undefined) return edit;
  const factory = palettes[edit.palette].colors;
  const overrides = edit.colorOverrides;
  const colors = factory.map((ink, i) =>
    Array.isArray(overrides) && typeof overrides[i] === "string" && /^#[0-9a-f]{6}$/i.test(overrides[i])
      ? overrides[i] : ink);
  const customized = colors.some((ink, i) => ink.toLowerCase() !== factory[i].toLowerCase());
  return { ...edit, colorOverrides: customized ? colors : undefined };
}

export function restoreProject(project: Project): Project {
  return {
    ...project,
    scenes: Object.fromEntries(Object.entries(project.scenes).map(([id, edit]) => {
      const inks = restoreInks(id, edit);
      return [id, edit.inkScore === undefined ? inks : { ...inks, inkScore: normalizeInkScore(edit.inkScore) }];
    })),
    artworkFrame: normalizeArtworkFrame(project.artworkFrame),
    ...restoreTitle(project.id, project.name, project.presetTitle),
    codeHighlight: normalizeCodeHighlight(project.codeHighlight),
    codeScrollHighlight: normalizeCodeScrollHighlight(project.codeScrollHighlight),
    codeBand: normalizeCodeBand(project.codeBand),
  };
}

export function freshScene(id: string, motionVersion: 1 | 2 = 2, style?: RevealStyle): SceneEdit {
  motionVersion = sceneMotionVersion(id, motionVersion);
  const p = getPreset(id, motionVersion);
  const revealStyle = normalizeRevealStyle(style);
  return {
    motionVersion,
    inkScore: undefined,
    build: runningBuild,
    processingSpeed: processingSpeedRange.default,
    revealStyle,
    revealReverse: false,
    glyphRamp: undefined,
    colorOverrides: undefined,
    values: Object.fromEntries(p.controls.map((c) => [c.key, c.default])),
    palette: 0,
    seed: 8,
    columns: p.columns,
    message: "For you, always.",
    locked: [],
    revision: getSourceRevision(id, getSourceBlocks(id, motionVersion, revealStyle)),
    fixedBlock: 0,
  };
}
export function firstProject(): Project {
  return {
    artworkFrame: "mount",
    build: runningBuild,
    name: getPreset("jellyfish").name,
    presetTitle: true,
    id: "jellyfish",
    scenes: { jellyfish: freshScene("jellyfish") },
    aspect: "portrait",
    includeCode: true,
    codeMode: "follow",
    codeHighlight: "off",
    codeScrollHighlight: "off",
    codeBand: { ...defaultCodeBand },
    split: 1 / 3,
    codeFontSize: 30,
    showStatus: false,
    duration: 20,
    fps: 30,
  };
}
let database: Promise<IDBDatabase> | undefined;
export function openProjectDatabase() {
  if (database) return database;
  const opening = new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("glyph-studio-projects", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("library");
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        database = undefined;
      };
      db.onclose = () => { if (database === opening) database = undefined; };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  });
  database = opening;
  void opening.catch(() => { if (database === opening) database = undefined; });
  return opening;
}
export async function readStored<T>(key: string): Promise<T | undefined> {
  const db = await openProjectDatabase();
  return new Promise((resolve, reject) => {
    const q = db.transaction("library").objectStore("library").get(key);
    q.onsuccess = () => resolve(q.result);
    q.onerror = () => reject(q.error);
  });
}
export async function saveStored(key: string, value: unknown) {
  const db = await openProjectDatabase();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("library", "readwrite");
    tx.objectStore("library").put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = name;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
export function timeLabel(seconds: number, full = true) {
  const hundredths = Math.max(0, Math.floor(seconds * 100 + 1e-7));
  const s = Math.floor(hundredths / 100);
  return (
    String(Math.floor(s / 60)).padStart(2, "0") +
    ":" +
    String(Math.floor(s) % 60).padStart(2, "0") +
    (full
      ? "." + String(hundredths % 100).padStart(2, "0")
      : "")
  );
}
export const ratioLabel: Record<Aspect, string> = {
  portrait: "9:16",
  square: "1:1",
  landscape: "16:9",
};
