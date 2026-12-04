import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AudioPanel, useStudioAudio } from "./audio";
import { readSettings, routeOf } from "./audio/model";
import {
  readVariations,
  libraryReadError,
  type SavedVariation,
} from "./variations/library";
import { useVariationLibrary } from "./variations/useVariationLibrary";
import { getPreset, getSourceBlocks, presets } from "./art";
import { prepareScene, SceneLoadError } from "./art/prepareScene";
import { prepareDrawingSource } from "./art/source";
import { actionCue } from "./actionCues";
import { ImageFraming } from "./ImageFraming";
import { InkScoreEditor } from "./InkScoreEditor";
import { normalizeInkScore, type InkScore } from "./art/inkScore";
import { InspectorFrame } from "./InspectorFrame";
import { RevealControls } from "./RevealControls";
import { normalizeRevealStyle, type RevealStyle } from "./art/reveal";
import { ArtworkFrameControl } from "./ArtworkFrameControl";
import { PaletteControl } from "./PaletteControl";
import { ArtRequest } from "./ArtRequest";
import { normalizeArtworkFrame } from "./art/artworkFrame";
import {
  drawingDuration,
  normalizeProcessingSpeed,
  processingSpeedRange,
} from "./art/timing";
import { getFrameSize, getSourceRevision, matchImageAspect, resolveSceneCodeHighlight } from "./export";
import { codeHighlightOptions, normalizeCodeHighlight } from "./export/codeHighlight";
import {
  normalizeCodeBand,
  normalizeCodeScrollHighlight,
} from "./export/codeScrollHighlight";
import { ScrollHighlightControls } from "./ScrollHighlightControls";
import type { FrameConfig } from "./export";
import { Icon } from "./Icons";
import { PunchTape } from "./PunchTape";
import { SceneRack } from "./SceneRack";
import { catalogueAnchor, findShelf, sceneMotionVersion, shelfLink, type GalleryShelf } from "./art/collections";
import { Dialog, Gallery, Range, Transport } from "./WorkspaceParts";
import { Stage, type StageView } from "./Stage";
import { DrawingSequence } from "./DrawingSequence";
import {
  orderedDrawingPasses,
  sourcePassTitle,
} from "./export/sourcePresentation";
import { ExportDialog } from "./ExportDialog";
import { SourceReader } from "./SourceReader";
import {
  firstProject,
  freshScene,
  readStored,
  restoreProject,
  restoreTitle,
  saveStored,
  ratioLabel,
  runningBuild,
  readPlayhead,
} from "./project";
import type { Project, SceneEdit, Blocks } from "./project";
import "./studio.css";
import "./screening.css";
import "./type.css";
import "./teleprint.css";
import "./filmCut.css";

type Modal = "source" | "export" | "rename" | "variation" | "upgrade" | "ink" | null;
const studioScenes = presets.filter((p) => p.id !== "image");
function shelfFromHash(): GalleryShelf {
  return findShelf(location.hash) ?? "All scenes";
}
type StudioPage = "studio" | "presets" | "request-art";
function tabFromHash(): StudioPage {
  const hash = window.location.hash;
  if (hash === "#request-art") return "request-art";
  return findShelf(hash) || hash === "#preset-iris" ||
    studioScenes.some(({ id }) => hash === "#" + catalogueAnchor(id))
    ? "presets"
    : "studio";
}

const inspectorTabs = ["scene", "audio", "code"] as const;
const inspectorIcons = { scene: "sliders", audio: "audio", code: "code" } as const;
const compactControls = "(max-width: 760px)";

export default function App({
  initial,
  initialVariations,
  initialLibraryError = "",
}: {
  initial?: Project;
  initialVariations?: SavedVariation[];
  initialLibraryError?: string;
}) {
  const [project, setProject] = useState<Project>(() =>
    initial
      ? { ...firstProject(), ...restoreProject(initial), build: initial.build || runningBuild }
      : firstProject(),
  );
  const history = useRef<Project[]>([]),
    future = useRef<Project[]>([]),
    dragOrigin = useRef<Project | null>(null),
    projectRef = useRef(project);
  projectRef.current = project;
  const [tab, setActiveTab] = useState(tabFromHash),
    [inspector, setInspector] = useState<"scene" | "audio" | "code">("scene");
  const previousTab = useRef(tab);
  const [sequenceCurrent, setSequenceCurrent] = useState(() => location.hash === "#drawing-sequence");
  const [shelf, setShelf] = useState(shelfFromHash);
  const [plateHash, setPlateHash] = useState(() => location.hash);
  useEffect(() => {
    if (tab !== "request-art") return;
    const state = window.history.state;
    if (state?.suggestedScene !== undefined) {
      const { suggestedScene, ...rest } = state;
      window.history.replaceState(rest, "");
    }
  }, [tab]);
  useEffect(() => {
    const page = tab === "request-art" ? "Request ASCII art"
      : tab === "presets" ? (shelf === "All scenes" ? "Scene collection" : shelf)
      : sequenceCurrent ? project.name + " · Drawing sequence" : project.name;
    document.title = page + " · Teleprint Studio";
  }, [tab, shelf, sequenceCurrent, project.name]);
  const [modal, setModal] = useState<Modal>(null),
    [draft, setDraft] = useState(""),
    [saveState, setSaveState] = useState("Saving…"),
    [toast, setToast] = useState("");
  const [cutOpen, setCutOpen] = useState(false);
  const restoreTransport = useRef<(() => void) | null>(null);
  const library = useVariationLibrary(
    initialVariations ?? [],
    initialLibraryError,
  );
  const [savingVariation, setSavingVariation] = useState(false),
    [variationError, setVariationError] = useState(""),
    [mobile, setMobile] = useState<"inspector" | null>(null);
  const [compactInspector, setCompactInspector] = useState(() => matchMedia(compactControls).matches);
  const controlsOpener = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const size = matchMedia(compactControls);
    const resize = () => {
      const activeTab = document.activeElement?.closest("#inspector")
        ?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.id;
      setCompactInspector(size.matches);
      if (!size.matches) setMobile(null);
      if (activeTab) requestAnimationFrame(() => {
        const id = size.matches
          ? activeTab === "tab-scene" ? "controls-toggle" : activeTab.replace("tab-", "controls-")
          : activeTab;
        document.getElementById(id)?.focus({ preventScroll: true });
      });
    };
    size.addEventListener("change", resize);
    return () => size.removeEventListener("change", resize);
  }, []);
  const [view, setView] = useState<StageView>("canvas"),
    [decodedImage, setDecodedImage] = useState<{
      data: string;
      picture: HTMLImageElement;
    } | null>(null),
    [failedImage, setFailedImage] = useState<string | null>(null),
    [importingImage, setImportingImage] = useState(false),
    [archive, setArchive] = useState<{
      revision: string;
      blocks: Blocks;
    } | null>(null);
  const imageInput = useRef<HTMLInputElement>(null),
    replacingImage = useRef(false),
    imageRequest = useRef(0),
    extra = useRef<HTMLDetailsElement>(null);
  const image =
    decodedImage && decodedImage.data === project.imageData
      ? decodedImage.picture
      : null;
  const missingImage = project.id === "image" && !image &&
    (!project.imageData || project.imageData === failedImage);
  const imageAspect =
    image && matchImageAspect(image.naturalWidth, image.naturalHeight);
  const [initialPlayhead] = useState(() =>
    matchMedia("(prefers-reduced-motion: reduce)").matches
      ? initial
        ? readPlayhead(project.duration)
        : drawingDuration(project.duration, project.scenes[project.id]?.processingSpeed)
      : 0,
  );
  const audio = useStudioAudio(project.duration, initialPlayhead, project.id, tab === "studio");
  const edit = project.scenes[project.id] ?? freshScene(project.id);
  const motionVersion = sceneMotionVersion(project.id, edit.motionVersion ?? 1);
  const p = getPreset(project.id, motionVersion);
  function setTab(next: StudioPage) {
    if (window.location.hash !== "#" + next)
      window.history.pushState(null, "", "#" + next);
    setActiveTab(next);
    setSequenceCurrent(false);
  }
  useEffect(() => {
    const follow = () => {
      const active = tabFromHash();
      setSequenceCurrent(location.hash === "#drawing-sequence");
      if (active !== "studio" || location.hash === "#drawing-sequence") {
        restoreTransport.current = null;
        setMobile(null);
        setModal(current => current === "source" || current === "ink" ? null : current);
      }
      if (active === "presets") {
        if (location.hash === "#preset-iris")
          window.history.replaceState(window.history.state, "", "#" + catalogueAnchor("iris"));
        const collection = findShelf(location.hash);
        setShelf(collection ?? "All scenes");
        if (collection && location.hash !== shelfLink(collection))
          window.history.replaceState(window.history.state, "", shelfLink(collection));
      }
      setPlateHash(location.hash);
      setActiveTab(active);
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  useLayoutEffect(() => {
    if (tab === "studio" && sequenceCurrent) {
      const sequence = document.getElementById("drawing-sequence");
      sequence?.scrollIntoView({ block: "start" });
      sequence?.focus({ preventScroll: true });
    }
  }, [tab, sequenceCurrent]);
  useLayoutEffect(() => {
    if (tab === "presets" && location.hash.startsWith("#preset-")) {
      const card = document.getElementById(location.hash.slice(1));
      card?.focus({ preventScroll: true });
      card?.scrollIntoView({ block: "center" });
    } else if (
      previousTab.current !== tab &&
      location.hash !== "#drawing-sequence"
    ) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    if (previousTab.current !== tab && location.hash !== "#drawing-sequence" && !location.hash.startsWith("#preset-")) {
      document.getElementById("work-surface")?.focus({ preventScroll: true });
    }
    previousTab.current = tab;
  }, [tab, plateHash, shelf]);
  const revealStyle = normalizeRevealStyle(edit.revealStyle);
  const blocks = useMemo(() => getSourceBlocks(project.id, motionVersion, revealStyle), [project.id, motionVersion, revealStyle]),
    currentRevision = useMemo(
      () => getSourceRevision(project.id, blocks),
      [project.id, blocks],
    );
  const stale = edit.revision !== currentRevision;
  const readable = stale
    ? archive?.revision === edit.revision
      ? archive.blocks
      : []
    : blocks;
  const [outputSizeW, outputSizeH] = getFrameSize(project.aspect);
  const originalBuild = edit.build || project.build;
  const pausedPosition = audio.playing ? null : audio.currentTime();
  const lastStoredPosition = useRef<number | undefined>(undefined);
  useEffect(() => {
    const remember = () => {
      const position = audio.currentTime();
      if (lastStoredPosition.current === position) return;
      try {
        localStorage.setItem(
          "glyph-studio-position",
          String(position),
        );
        lastStoredPosition.current = position;
      } catch {
        /* storage unavailable */
      }
    };
    if (pausedPosition !== null) remember();
    const timer = pausedPosition === null ? setInterval(remember, 1000) : undefined;
    window.addEventListener("pagehide", remember);
    return () => {
      clearInterval(timer);
      window.removeEventListener("pagehide", remember);
    };
  }, [pausedPosition, audio.currentTime]);
  const startOnce = useRef(false);
  useEffect(() => {
    if (tab !== "studio" || sequenceCurrent) {
      startOnce.current = true;
      audio.pause();
      return;
    }
    if (startOnce.current) return;
    startOnce.current = true;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      void audio.play();
  }, [tab, sequenceCurrent, audio.pause, audio.play]);
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => {
      if (preference.matches) audio.pause();
    };
    preference.addEventListener("change", change);
    return () => preference.removeEventListener("change", change);
  }, [audio.pause]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3800);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    let live = true;
    void saveStored("source:" + currentRevision, blocks).catch(() => {});
    if (stale)
      readStored<Blocks>("source:" + edit.revision)
        .then((v) => {
          if (live && v) setArchive({ revision: edit.revision, blocks: v });
        })
        .catch(() => {});
    return () => {
      live = false;
    };
  }, [blocks, currentRevision, edit.revision, stale]);
  useEffect(() => {
    const data = project.imageData;
    if (!data) {
      setDecodedImage(null);
      return;
    }
    if (image) return;
    let current = true;
    const picture = new Image();
    picture.src = data;
    void picture.decode().then(
      () => {
        if (current) setDecodedImage({ data, picture });
      },
      () => {
        if (current) setFailedImage(data);
      },
    );
    return () => {
      current = false;
    };
  }, [project.imageData, image]);
  useEffect(() => {
    let active = true;
    const pending = window.setTimeout(() => {
      if (active) setSaveState("Saving…");
    }, 250);
    saveStored(activeProjectKey(), project).then(
      () => {
        clearTimeout(pending);
        if (active) setSaveState("Saved locally");
      },
      () => {
        clearTimeout(pending);
        if (active) setSaveState("Local save unavailable");
      },
    );
    return () => {
      active = false;
      clearTimeout(pending);
    };
  }, [project]);
  function commit(next: Project) {
    const old = projectRef.current;
    if (old === next) return;
    if (!dragOrigin.current || dragOrigin.current === old)
      history.current = [...history.current.slice(-59), old];
    future.current = [];
    projectRef.current = next;
    setProject(next);
  }
  function update(delta: Partial<Project>) {
    commit({ ...projectRef.current, ...delta });
  }
  function changeScene(delta: Partial<SceneEdit>) {
    const old = projectRef.current;
    update({
      scenes: {
        ...old.scenes,
        [old.id]: { ...(old.scenes[old.id] ?? freshScene(old.id)), ...delta },
      },
    });
  }
  function undo(redo = false) {
    const from = redo ? future.current : history.current,
      to = redo ? history.current : future.current;
    const last = from.pop();
    if (last) {
      cancelImageImport();
      to.push(projectRef.current);
      projectRef.current = last;
      setProject(last);
    }
  }
  function startDrawing(duration: number, processingSpeed?: number) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      audio.pause();
      audio.seek(drawingDuration(duration, processingSpeed));
    } else {
      audio.seek(0);
      if (!audio.playing) void audio.play();
    }
  }
  function openWhenReady(id: string, version: 1 | 2, open: () => void) {
    cancelImageImport();
    const request = imageRequest.current;
    const route = location.hash;
    const ready = prepareScene(id, version);
    if (!ready) { open(); return; }
    const current = () => request === imageRequest.current && route === location.hash;
    setToast("Opening " + getPreset(id).name + "…");
    void ready.then(() => {
      if (!current()) return;
      setToast("");
      open();
    }, () => { if (current()) setToast(new SceneLoadError().message); });
  }
  function selectScene(id: string) {
    const edit = projectRef.current.scenes[id];
    openWhenReady(id, edit ? edit.motionVersion ?? 1 : 2, () => installScene(id));
  }
  function installScene(id: string) {
    const old = projectRef.current;
    const name = old.presetTitle ? getPreset(id).name : old.name;
    const edit = currentSceneEdit(id, old.scenes[id]);
    commit({
      ...old,
      build: runningBuild,
      id,
      name,
      scenes: old.scenes[id] === edit
        ? old.scenes
        : { ...old.scenes, [id]: edit },
    });
    startDrawing(old.duration, old.scenes[id]?.processingSpeed);
    if (tab !== "studio" || location.hash !== "#studio") setTab("studio");
    setInspector("scene");
    setMobile(null);
    if (extra.current) extra.current.open = false;
    if (tab === "studio") returnToArtwork();
  }
  function returnToArtwork() {
    requestAnimationFrame(() => {
      const monitor = document.getElementById("artwork-monitor");
      monitor?.focus({ preventScroll: true });
      if (monitor && monitor.getBoundingClientRect().top < 0)
        monitor.scrollIntoView({ block: "start", behavior: "instant" });
    });
  }
  function replayFromControls() {
    audio.previewRange(0, openingSeconds);
    if (mobile) {
      setMobile(null);
      returnToArtwork();
    }
  }
  function openInkScore() {
    restoreTransport.current = audio.suspendPlayback();
    setModal("ink");
  }
  function closeReview() {
    const restore = restoreTransport.current;
    restoreTransport.current = null;
    setModal(null);
    if (tab === "studio" && !sequenceCurrent) restore?.();
  }
  function applyInkScore(score: InkScore) {
    restoreTransport.current = null;
    audio.pause();
    const next = score.cues.length ? normalizeInkScore(score) : undefined;
    const previous = edit.inkScore?.cues.length ? normalizeInkScore(edit.inkScore) : undefined;
    if (JSON.stringify(next) !== JSON.stringify(previous)) changeScene({ inkScore: next });
    setModal(null);
    setMobile(null);
    setView("output");
    returnToArtwork();
  }
  function changeReveal(style: RevealStyle, reverse: boolean) {
    const next: Partial<SceneEdit> = { revealStyle: style, revealReverse: reverse };
    if (!stale) next.revision = getSourceRevision(p.id, getSourceBlocks(p.id, motionVersion, style));
    changeScene(next);
    const time = audio.currentTime();
    if (time <= openingSeconds * .05 || time >= openingSeconds * .95)
      audio.seek(audio.playing ? 0 : openingSeconds * .42);
  }
  const [exportCue, setExportCue] = useState(false);
  function openModal(m: Modal, fromCue = false) {
    restoreTransport.current = null;
    if (m === "export") {
      setExportCue(fromCue);
      if (fromCue) audio.pause();
      else restoreTransport.current = audio.suspendPlayback();
    }
    if (m === "rename") setDraft(project.name);
    if (m === "variation" || m === "upgrade") {
      const suffix = m === "upgrade" ? " enhanced" : " variation";
      setDraft(project.name.slice(0, 60 - suffix.length).trimEnd() + suffix);
      setVariationError("");
    }
    setModal(m);
  }
  function openControls(next: typeof inspector) {
    setTab("studio");
    setInspector(next);
    if (compactInspector) {
      controlsOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      document.getElementById("artwork-monitor")?.scrollIntoView({ block: "start", behavior: "instant" });
      setMobile("inspector");
    } else {
      requestAnimationFrame(() => {
        document.getElementById("tab-" + next)?.focus({ preventScroll: true });
      });
    }
  }
  function closeControls() {
    setMobile(null);
    const opener = controlsOpener.current;
    requestAnimationFrame(() => {
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    });
  }
  const appState = useRef({ modal, audio, tab, sequenceCurrent });
  appState.current = { modal, audio, tab, sequenceCurrent };
  useEffect(() => {
    function key(e: KeyboardEvent) {
      const target = e.target instanceof HTMLElement ? e.target : null;
      const current = appState.current;
      if (current.modal || current.tab === "request-art") return;
      if (target?.closest('input:not([type="range"]),textarea,select,[contenteditable=true],dialog'))
        return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo(e.shiftKey);
      } else if (
        e.code === "Space" &&
        current.tab === "studio" &&
        !current.sequenceCurrent &&
        !target?.closest("input,button,summary,a,#drawing-sequence")
      ) {
        e.preventDefault();
        if (current.audio.playing) current.audio.pause();
        else void current.audio.play();
      }
    }
    const endDrag = () => { dragOrigin.current = null; };
    window.addEventListener("keydown", key);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    window.addEventListener("blur", endDrag);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
      window.removeEventListener("blur", endDrag);
    };
  }, []);
  const cfg = useMemo<FrameConfig>(() => ({
    id: project.id,
    projectTitle: project.name,
    artworkFrame: project.artworkFrame,
    motionVersion,
    inkScore: edit.inkScore,
    processingSpeed: normalizeProcessingSpeed(edit.processingSpeed),
    revealStyle,
    revealReverse: edit.revealReverse === true,
    glyphRamp: edit.glyphRamp,
    colorOverrides: edit.colorOverrides,
    values: edit.values,
    palette: edit.palette,
    seed: edit.seed,
    columns: edit.columns,
    image,
    message: edit.message,
    aspect: project.aspect,
    includeCode: project.includeCode,
    split: project.split,
    codeMode: project.codeMode,
    codeHighlight: project.codeHighlight,
    codeScrollHighlight: project.codeScrollHighlight,
    codeBand: project.codeBand,
    fixedBlock: edit.fixedBlock,
    showStatus: project.showStatus,
    sourceRevision: edit.revision,
    sourceBlocks: stale ? undefined : blocks,
    codeFontSize: project.codeFontSize,
    duration: project.duration,
    fps: project.fps,
    audioAt: audio.reactiveValue,
    valuesAt: (t) => audio.modulateValues(edit.values, p.controls, t),
    soundtrack:
      audio.wav && audio.settings.includeSound
        ? {
            file: audio.wav,
            trimStart: audio.settings.trimStart,
            trimEnd: audio.settings.trimEnd,
            offset: audio.settings.offset,
            loop: audio.settings.loop,
          }
        : null,
  }), [project, edit, motionVersion, image, revealStyle, stale, blocks, p.controls,
    audio.wav, audio.settings, audio.reactiveValue, audio.modulateValues]);
  const highlightColors = useMemo(() => resolveSceneCodeHighlight({
    id: p.id, motionVersion, palette: edit.palette,
    colorOverrides: edit.colorOverrides, codeHighlight: project.codeHighlight,
  }), [p.id, motionVersion, edit.palette, edit.colorOverrides, project.codeHighlight]);
  function toggleCode(b: boolean) {
    if (b && stale) {
      setToast("Use the current preset revision before including its code.");
      return;
    }
    update({ includeCode: b });
    setView("output");
  }
  function previewScrollHighlight() {
    setView("output");
    const length = Math.min(3, project.duration);
    const start = Math.min(audio.currentTime(), project.duration - length);
    audio.previewRange(start, start + length);
    if (mobile) {
      setMobile(null);
      returnToArtwork();
    }
  }
  function cancelImageImport() {
    imageRequest.current++;
    setImportingImage(false);
  }
  function chooseImage(replace = false) {
    replacingImage.current = replace;
    imageInput.current?.click();
  }
  function fitOriginal() {
    if (!imageAspect) return;
    update({
      aspect: imageAspect,
      scenes: {
        ...project.scenes,
        image: { ...edit, values: { ...edit.values, zoom: 100, focusX: 50, focusY: 50, focusPlaced: 0 } },
      },
    });
  }
  async function importImage(file: File | undefined, replace: boolean) {
    if (!file) return;
    const request = ++imageRequest.current;
    setImportingImage(true);
    const url = URL.createObjectURL(file);
    try {
      const pic = new Image();
      pic.src = url;
      await pic.decode();
      if (request !== imageRequest.current) return;
      const { naturalWidth, naturalHeight } = pic;
      if (!naturalWidth || !naturalHeight) throw new Error("Empty image");
      const scale = Math.min(1, 1600 / Math.max(naturalWidth, naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(naturalWidth * scale));
      c.height = Math.max(1, Math.round(naturalHeight * scale));
      const ctx = c.getContext("2d");
      if (!ctx) throw new Error("Image canvas unavailable");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(pic, 0, 0, c.width, c.height);
      const data = c.toDataURL("image/png");
      const picture = new Image();
      picture.src = data;
      await picture.decode();
      if (request !== imageRequest.current) return;
      const aspect = matchImageAspect(c.width, c.height);
      const old = projectRef.current;
      setDecodedImage({ data, picture });
      setFailedImage(null);
      if (replace && old.id === "image") {
        update({ imageData: data });
        setToast("Source image restored. Your framing and film cut are ready.");
        return;
      }
      commit({
        ...old,
        build: runningBuild,
        id: "image",
        name: file.name.replace(/\.[^.]+$/, "").trim().slice(0, 60) || getPreset("image").name,
        presetTitle: false,
        aspect,
        imageData: data,
        scenes: { ...old.scenes, image: freshScene("image") },
      });
      startDrawing(old.duration);
      setTab("studio");
      setView("canvas");
      setInspector("scene");
      setMobile(null);
      returnToArtwork();
      setToast(`Image fitted to ${ratioLabel[aspect]} ${aspect}.`);
    } catch {
      if (request === imageRequest.current)
        setToast(
          "This image could not be decoded. Choose a PNG, JPEG or WebP image.",
        );
    } finally {
      URL.revokeObjectURL(url);
      if (request === imageRequest.current) setImportingImage(false);
    }
  }
  async function saveVariation() {
    const name = draft.trim();
    if (!name || savingVariation) return;
    setSavingVariation(true);
    setVariationError("");
    const {
      aspect,
      includeCode,
      codeMode,
      codeHighlight,
      codeScrollHighlight,
      codeBand,
      codeFontSize,
      split,
      showStatus,
      duration,
      fps,
    } = project;
    try {
      const upgrading = modal === "upgrade";
      if (upgrading) await prepareDrawingSource(p.id, 2);
      const enhanced = upgrading ? freshScene(p.id, 2, revealStyle) : null;
      const savedEdit = enhanced ? {
        ...edit, motionVersion: 2 as const, revision: enhanced.revision, build: runningBuild,
        fixedBlock: 0, values: { ...enhanced.values, ...edit.values },
      } : edit;
      const position = audio.currentTime();
      await library.update({
        add: [
          {
            key: crypto.randomUUID(),
            name,
            projectTitle: upgrading ? name : project.name,
            presetTitle: upgrading ? false : project.presetTitle,
            scene: p.id,
            edit: structuredClone(savedEdit),
            composition: {
              aspect,
              artworkFrame: project.artworkFrame,
              includeCode,
              codeMode,
              codeHighlight,
              codeScrollHighlight,
              codeBand,
              codeFontSize,
              split,
              showStatus,
              duration,
              fps,
            },
            audio: audio.snapshot(),
            position,
            preview: {
              audio: audio.reactiveValue(position),
              values: audio.modulateValues(savedEdit.values, getPreset(p.id, savedEdit.motionVersion ?? 1).controls, position),
            },
            imageData: p.id === "image" ? project.imageData : undefined,
          },
        ],
      });
      if (upgrading) update({
        name, presetTitle: false, scenes: { ...project.scenes, [p.id]: savedEdit },
      });
      setModal(null);
      setToast(upgrading ? "Enhanced copy saved and opened." : "Variation saved on this device.");
    } catch (error) {
      setVariationError(
        error instanceof Error
          ? error.message
          : "This variation could not be saved.",
      );
    } finally {
      setSavingVariation(false);
    }
  }
  const recalledFrame = useRef<number | null>(null);
  useEffect(() => {
    if (recalledFrame.current === null) return;
    audio.seek(recalledFrame.current);
    recalledFrame.current = null;
  }, [project, audio.seek]);
  function applyVariation(v: SavedVariation) {
    openWhenReady(v.scene, v.edit.motionVersion ?? 1, () => installVariation(v));
  }
  function installVariation(v: SavedVariation) {
    const old = projectRef.current;
    const version = sceneMotionVersion(v.scene, v.edit.motionVersion ?? 1);
    const defaults = freshScene(v.scene, version, v.edit.revealStyle);
    const recalledEdit = {
      ...defaults,
      ...structuredClone(v.edit),
      motionVersion: version,
      values: { ...defaults.values, ...v.edit.values },
      build: runningBuild,
      revision: defaults.revision,
    };
    recalledFrame.current = v.position ?? 0;
    commit({
      ...old,
      ...v.composition,
      artworkFrame: normalizeArtworkFrame(v.composition?.artworkFrame),
      codeHighlight: normalizeCodeHighlight(v.composition?.codeHighlight),
      codeScrollHighlight: normalizeCodeScrollHighlight(v.composition?.codeScrollHighlight),
      codeBand: normalizeCodeBand(v.composition?.codeBand),
      build: runningBuild,
      id: v.scene,
      ...restoreTitle(v.scene, v.projectTitle ?? v.name, v.projectTitle ? v.presetTitle : false),
      imageData: v.scene === "image" ? v.imageData : old.imageData,
      scenes: { ...old.scenes, [v.scene]: recalledEdit },
    });
    audio.pause();
    if (v.audio)
      void audio.restore({
        ...v.audio,
        routes: {
          [v.scene]: routeOf(readSettings(v.audio.settings)),
          ...v.audio.routes,
        },
      });
    setTab("studio");
    setInspector("scene");
    setMobile(null);
  }
  function randomize() {
    const values = { ...edit.values };
    for (const q of p.controls) {
      if (edit.locked.includes(q.key)) continue;
      const steps = Math.round((q.max - q.min) / q.step);
      values[q.key] = Number(
        (q.min + Math.round(Math.random() * steps) * q.step).toFixed(4),
      );
    }
    changeScene({ values, seed: Math.floor(Math.random() * 9999) + 1 });
  }
  const idNumber = studioScenes.findIndex((s) => s.id === p.id) + 1;
  const localSaveFailed = saveState === "Local save unavailable";
  const openingSeconds = drawingDuration(project.duration, cfg.processingSpeed);
  const openingLabel = Number(openingSeconds.toFixed(2)) + " s";
  const cue = useMemo(() => {
    if (motionVersion === 1) return;
    const activeRoute = audio.settings.enabled && audio.settings.target && (audio.wav || audio.markers.length);
    return actionCue(p.id, edit.values, edit.seed, project.duration, openingSeconds, project.fps,
      activeRoute ? {
        target: audio.settings.target, at: t => audio.modulateValues(edit.values, p.controls, t),
      } : undefined);
  }, [motionVersion, p.id, p.controls, edit.values, edit.seed, project.duration, openingSeconds,
    project.fps, audio.settings.enabled, audio.settings.target, audio.wav, audio.markers.length, audio.modulateValues]);
  return (
    <>
      <a
        className="skip-content"
        href="#work-surface"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("work-surface")?.focus();
        }}
      >
        Skip to content
      </a>
      <header id={tab} className="app-header">
        <a
          className="brand"
          href="#studio"
          aria-label="Teleprint Studio home"
          onClick={(event) => {
            event.preventDefault();
            setTab("studio");
            window.scrollTo({ top: 0, behavior: "instant" });
          }}
        >
          <img
            className="brand-badge"
            src="/teleprint.svg"
            width="45"
            height="45"
            alt=""
          />
          <span className="wordmark">
            Teleprint <b>Studio</b>
          </span>
        </a>
        <nav aria-label="Main navigation">
          <a
            href="#studio"
            className={tab === "studio" && !sequenceCurrent ? "active" : ""}
            aria-current={tab === "studio" && !sequenceCurrent ? "page" : undefined}
          >
            <Icon name="screen" size={16} /> Workspace
          </a>
          <a
            href={shelfLink(shelf)}
            className={tab === "presets" ? "active" : ""}
            aria-current={tab === "presets" ? "page" : undefined}
          >
            <Icon name="grid" size={15} /> Presets
          </a>
          <a className={"sequence-link" + (sequenceCurrent ? " active" : "")} href="#drawing-sequence"
            aria-label="Drawing sequence" aria-current={sequenceCurrent ? "location" : undefined}>
            <Icon name="film" size={16} />
            <span><span className="sequence-link-prefix">Drawing </span>sequence</span>
          </a>
          <a href="#request-art"
            className={tab === "request-art" ? "active" : undefined}
            aria-current={tab === "request-art" ? "page" : undefined}>
            <Icon name="letter" size={16} /> Request art
          </a>
        </nav>
        {tab !== "request-art" && <div className="header-end">
          <span className="saved-state" role={localSaveFailed ? "alert" : undefined}>
            <Icon
              name={localSaveFailed ? "unsaved" : saveState === "Saving…" ? "clock" : "save"}
              size={15}
            />
            {saveState}
          </span>
          <button
            className="primary header-export"
            disabled={importingImage}
            onClick={() => openModal("export")}
          >
            <Icon name="export" size={17} /> Export
          </button>
        </div>}
      </header>
      <main id="work-surface" tabIndex={-1}>
        {tab === "request-art" ? (
          <ArtRequest suggestedScene={window.history.state?.suggestedScene} />
        ) : tab === "presets" ? (
          <Gallery
            artworkFrame={project.artworkFrame}
            artworkLayoutControl={<ArtworkFrameControl compact value={project.artworkFrame}
              onChange={artworkFrame => update({ artworkFrame })} />}
            filter={shelf}
            onShelf={(next) => {
              const hash = shelfLink(next);
              if (location.hash !== hash) window.history.pushState(null, "", hash);
              setShelf(next);
            }}
            selectedId={project.id}
            onRequestScene={idea => {
              window.history.pushState({ suggestedScene: idea }, "", "#request-art");
              setActiveTab("request-art");
              setSequenceCurrent(false);
            }}
            variations={library.items}
            libraryError={library.error}
            onImport={(items) => library.update({ add: items })}
            onSelect={selectScene}
            onVariation={applyVariation}
            onDelete={async (v) => {
              try {
                await library.update({ remove: v.key });
                setToast("Variation removed from this device.");
              } catch (error) {
                setToast(
                  error instanceof Error
                    ? error.message
                    : "This variation could not be removed.",
                );
              }
            }}
          />
        ) : (
          <>
            <div className="workspace-title">
              <div className="project-heading">
                <span className="project-kicker">
                  <i aria-hidden="true" /> ASCII motion editor
                </span>
                <div className="title-line">
                  <h1>{project.name}</h1>
                  <button
                    className="icon-button rename"
                    title="Rename project"
                    aria-label="Rename project"
                    onClick={() => openModal("rename")}
                  >
                    <Icon name="edit" size={15} />
                  </button>
                </div>
                <p className="brand-line">
                  Moving pictures, one character at a time.
                </p>
              </div>
              <PunchTape text={project.name} orientation="horizontal" />
              <div className="workspace-tools">
                <div className="format-tool">
                  <Icon name="screen" size={15} />
                  <span className="mobile-ratio">
                    {ratioLabel[project.aspect]}
                  </span>
                  <select
                    aria-label="Canvas aspect ratio"
                    value={project.aspect}
                    onChange={(e) => {
                      update({ aspect: e.target.value as Project["aspect"] });
                      if (p.id !== "image") setView("output");
                    }}
                  >
                    {Object.entries(ratioLabel).map(([k, v]) => (
                      <option key={k} value={k}>
                        {k[0].toUpperCase() + k.slice(1)} · {v}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="tool-sep" />
                <button
                  className="icon-button"
                  disabled={!history.current.length}
                  title="Undo"
                  onClick={() => undo()}
                >
                  <Icon name="undo" size={17} />
                </button>
                <button
                  className="icon-button"
                  disabled={!future.current.length}
                  title="Redo"
                  onClick={() => undo(true)}
                >
                  <Icon name="redo" size={17} />
                </button>
              </div>
            </div>
            {missingImage && (
              <div className="image-recovery">
                <p>Choose the original image to restore this study with its saved framing.</p>
                <button className="outline" disabled={importingImage} onClick={() => chooseImage(true)}>
                  {importingImage ? "Reading image…" : "Choose original image"}
                </button>
              </div>
            )}
            <div className="workspace-layout">
              <div className={"desk" + (mobile ? " open-inspector" : "")}>
                <Stage
                  config={cfg}
                  audio={audio}
                  view={view}
                  onView={setView}
                  suspended={modal === "export" || modal === "ink"}
                  onComposition={toggleCode}
                  onSource={() => openModal("source")}
                  missing={stale}
                />
                <Transport
                  audio={audio}
                  project={project}
                  openingSeconds={openingSeconds}
                  cue={cue}
                  onProof={() => openModal("export", true)}
                  onAudio={() => openControls("audio")}
                  onEditScore={openInkScore}
                  cutOpen={cutOpen}
                  onCutOpen={setCutOpen}
                  onCutChange={filmRange => changeScene({ filmRange })}
                  onCutDragStart={() => { dragOrigin.current = projectRef.current; }}
                  onExport={() => openModal("export")}
                />
                <div className="mobile-tools" role="group" aria-label="Workspace tools">
                  <a href="#scene-rack">
                    <Icon name="grid" size={16} /> Presets
                  </a>
                  {inspectorTabs.map(t => <button key={t}
                    id={t === "scene" ? "controls-toggle" : "controls-" + t}
                    aria-haspopup="dialog"
                    aria-label={t[0].toUpperCase() + t.slice(1) + " controls"}
                    aria-expanded={mobile === "inspector" && inspector === t}
                    aria-controls="inspector"
                    onClick={() => openControls(t)}
                  >
                    <Icon name={inspectorIcons[t]} size={16} /> {t[0].toUpperCase() + t.slice(1)}
                  </button>)}
                </div>
                <InspectorFrame compact={compactInspector} open={mobile === "inspector"} onClose={closeControls}
                  onPointerDownCapture={(event) => {
                    dragOrigin.current = (event.target as HTMLElement).matches("input.range-line")
                      ? projectRef.current : null;
                  }}
                >
                  <div className="inspector-nav">
                    <div
                      className="inspector-tabs"
                      role="tablist"
                      aria-label="Inspector"
                    >
                      {inspectorTabs.map((t, index) => (
                        <button
                          key={t}
                          id={"tab-" + t}
                          role="tab"
                          tabIndex={t === inspector ? 0 : -1}
                          aria-selected={t === inspector}
                          aria-controls="inspector-panel"
                          onKeyDown={(event) => {
                            const offsets = {
                              ArrowRight: 1,
                              ArrowLeft: -1,
                              Home: -index,
                              End: inspectorTabs.length - index - 1,
                            };
                            const offset =
                              offsets[event.key as keyof typeof offsets];
                            if (offset === undefined) return;
                            event.preventDefault();
                            const next =
                              inspectorTabs[
                                (index + offset + inspectorTabs.length) %
                                  inspectorTabs.length
                              ];
                            setInspector(next);
                            document.getElementById("tab-" + next)?.focus();
                          }}
                          onClick={() => setInspector(t)}
                        >
                          <Icon name={inspectorIcons[t]} size={15} />
                          {t[0].toUpperCase() + t.slice(1)}
                        </button>
                      ))}
                    </div>
                    {compactInspector && <button
                      className="mobile-close"
                      aria-label="Close controls"
                      onClick={closeControls}
                    >
                      <Icon name="close" />
                    </button>}
                  </div>
                  <div
                    className="inspector-body"
                    key={inspector}
                    id="inspector-panel"
                    tabIndex={0}
                    role="tabpanel"
                    aria-labelledby={"tab-" + inspector}
                  >
                    {inspector === "audio" ? (
                      <AudioPanel audio={audio} controls={p.controls} sceneId={motionVersion === 2 ? p.id : undefined} />
                    ) : inspector === "code" ? (
                      <>
                        {!project.presetTitle && <div className="scene-meta"><span className="section-kicker">Drawing code</span></div>}
                        <h2>{project.presetTitle ? "Drawing code" : project.name}</h2>
                        <div className="source-intro">
                          <label className="check">
                            <input
                              type="checkbox"
                              checked={project.includeCode}
                              onChange={(e) => toggleCode(e.target.checked)}
                            />
                            Include in composition
                          </label>
                          <button className="text-button" onClick={() => openModal("source")}>
                            <Icon name="code" size={16} /> Inspect source
                          </button>
                        </div>
                        <p className="inspector-note">
                          Follow the drawing as it develops, or hold one excerpt on screen.
                        </p>
                        <label className="field" htmlFor="source-selection">
                          Source selection
                          <select id="source-selection" aria-label="Source selection"
                            value={project.codeMode}
                            onChange={(e) =>
                              update({
                                codeMode: e.target.value as "fixed" | "follow",
                              })
                            }
                          >
                            <option value="follow">Follow scene</option>
                            <option value="fixed">Fixed excerpt</option>
                          </select>
                        </label>
                        {project.codeMode === "fixed" && (
                          <label className="field">
                            Excerpt
                            <select
                              value={edit.fixedBlock}
                              onChange={(e) =>
                                changeScene({ fixedBlock: +e.target.value })
                              }
                            >
                              {orderedDrawingPasses(readable).map(
                                ({ cue, index }) => (
                                  <option key={index} value={index}>
                                    {sourcePassTitle(cue.symbol)}
                                  </option>
                                ),
                              )}
                            </select>
                          </label>
                        )}
                        <div className="highlight-control">
                          <label className="field" htmlFor="code-highlight">
                            Syntax colors
                            <select
                              id="code-highlight"
                              aria-describedby="code-highlight-description"
                              value={project.codeHighlight}
                              onChange={(e) => {
                                update({ codeHighlight: normalizeCodeHighlight(e.target.value) });
                                if (project.includeCode && !stale) setView("output");
                              }}
                            >
                              {codeHighlightOptions.map(({ value, label }) => (
                                <option key={value} value={value}>{label}</option>
                              ))}
                            </select>
                          </label>
                          <div className="highlight-caption">
                            <span className="highlight-swatch" aria-hidden="true">
                              {[highlightColors.keyword, highlightColors.call, highlightColors.literal].map((color, i) => (
                                <i key={i} style={{ backgroundColor: color }} />
                              ))}
                            </span>
                            <span id="code-highlight-description">
                              {codeHighlightOptions.find(({ value }) => value === project.codeHighlight)?.description}
                            </span>
                          </div>
                        </div>
                        <details className="code-fit">
                          <summary>Panel size and status</summary>
                          <Range
                            label="Panel height"
                            min={25}
                            max={45}
                            value={project.split * 100}
                            unit="%"
                            onChange={(v) => update({ split: v / 100 })}
                          />
                          <Range
                            label="Code type size"
                            min={18}
                            max={42}
                            value={project.codeFontSize}
                            unit="px"
                            onChange={(v) => update({ codeFontSize: v })}
                          />
                          <label className="check">
                            <input
                              type="checkbox"
                              checked={project.showStatus}
                              onChange={(e) => update({ showStatus: e.target.checked })}
                            />
                            Show scene status
                          </label>
                        </details>
                        <ScrollHighlightControls
                          motion={project.codeScrollHighlight}
                          band={project.codeBand}
                          includeCode={project.includeCode}
                          canPreview={project.includeCode && !stale}
                          onMotion={(codeScrollHighlight) => {
                            update({ codeScrollHighlight });
                            if (project.includeCode && !stale) setView("output");
                          }}
                          onBand={(delta) => {
                            update({ codeBand: { ...projectRef.current.codeBand, ...delta } });
                            if (project.includeCode && !stale) setView("output");
                          }}
                          onPreview={previewScrollHighlight}
                        />
                        {stale && (
                          <div role="alert" className="feedback caution">
                            The project uses an earlier source revision.
                            {originalBuild &&
                              originalBuild !== runningBuild && (
                                <a
                                  className="text-button"
                                  href={
                                    "/?build=" +
                                    encodeURIComponent(originalBuild)
                                  }
                                >
                                  Open original build
                                </a>
                              )}
                            <button
                              className="text-button"
                              onClick={() =>
                                changeScene({
                                  revision: currentRevision,
                                  build: runningBuild,
                                  fixedBlock: 0,
                                })
                              }
                            >
                              Use current preset revision
                            </button>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="scene-meta">
                          <span className="section-kicker">{p.category}</span>
                          <span className="meta-id">
                            {idNumber
                              ? String(idNumber).padStart(2, "0")
                              : "IMG"}
                          </span>
                        </div>
                        <h2>{p.name}</h2>
                        <p className="scene-description">{p.description}</p>
                        {p.unfolding && <details key={p.id} className="scene-unfolding">
                          <summary>How the scene unfolds</summary>
                          <p>{p.unfolding}</p>
                          {p.after && <div className="scene-reference">
                            <span>Portrait source</span>
                            <a href={p.after.url} target="_blank" rel="noreferrer">{p.after.work}</a>
                            <small>{p.after.artist} · {p.after.license}</small>
                          </div>}
                        </details>}
                        <ArtworkFrameControl value={project.artworkFrame}
                          onChange={artworkFrame => update({ artworkFrame })} />
                        {motionVersion === 1 && (
                          <div className="motion-edition">
                            <span>Original motion</span>
                            <button className="text-button" onClick={() => openModal("upgrade")}>
                              Make enhanced copy <Icon name="arrow" size={13} />
                            </button>
                          </div>
                        )}
                        {p.id === "image" && imageAspect && (
                          <div className="image-fit">
                            <span>
                              Best fit{" "}
                              <strong>{ratioLabel[imageAspect]}</strong>
                            </span>
                            <button
                              type="button"
                              disabled={
                                project.aspect === imageAspect &&
                                (edit.values.zoom ?? 100) === 100 &&
                                (edit.values.focusX ?? 50) === 50 &&
                                (edit.values.focusY ?? 50) === 50 &&
                                !edit.values.focusPlaced
                              }
                              onClick={fitOriginal}
                              title="Restore the original fit and automatic drawing origin"
                            >
                              <Icon name="reset" size={13} /> Fit original
                            </button>
                          </div>
                        )}
                        {p.id === "image" && image && motionVersion === 2 && (
                          <ImageFraming image={image} values={edit.values}
                            onChange={delta => changeScene({ values: { ...edit.values, ...delta } })} />
                        )}
                        <div className="opening-control">
                          <RevealControls style={revealStyle} reverse={cfg.revealReverse === true} onChange={changeReveal} />
                          <Range
                            label="Processing speed"
                            min={processingSpeedRange.min}
                            max={processingSpeedRange.max}
                            step={processingSpeedRange.step}
                            value={cfg.processingSpeed ?? processingSpeedRange.default}
                            resetValue={processingSpeedRange.default}
                            unit="×"
                            descriptionId="opening-length"
                            onChange={(value) => changeScene({ processingSpeed: value })}
                          />
                          <div className="opening-details">
                            <span id="opening-length">
                              <Icon name="clock" size={14} /> {openingLabel} to draw
                            </span>
                            <button type="button" onClick={replayFromControls}>
                              <Icon name="reset" size={13} /> Preview opening
                            </button>
                          </div>
                          <div className="score-launcher">
                            <div><strong>Ink Score</strong>
                              <span>{edit.inkScore?.cues.length
                                ? (edit.inkScore.cues.length === 1 ? "1 cue" : edit.inkScore.cues.length + " cues") + (edit.inkScore.enabled ? "" : " · Off")
                                : "Choose which details appear on cue."}</span>
                            </div>
                            <button type="button" aria-haspopup="dialog" disabled={p.id === "image" && !image}
                              onClick={openInkScore}>
                              {edit.inkScore?.cues.length ? "Edit score" : "Direct the reveal"} <Icon name="arrow" size={14} />
                            </button>
                          </div>
                        </div>
                        {p.controls.slice(0, 2).map((q) => (
                          <Range
                            key={q.key}
                            label={q.label}
                            value={edit.values[q.key] ?? q.default}
                            min={q.min}
                            max={q.max}
                            step={q.step}
                            unit={q.unit}
                            resetValue={q.default}
                            onChange={(v) =>
                              changeScene({
                                values: { ...edit.values, [q.key]: v },
                              })
                            }
                          />
                        ))}
                        <PaletteControl key={p.id} palettes={p.palettes} edit={edit}
                          originalImage={p.id === "image"} onChange={changeScene} />
                        {p.id === "rose" && (
                          <label className="field">
                            Dedication
                            <textarea
                              maxLength={100}
                              rows={2}
                              value={edit.message}
                              onChange={(e) =>
                                changeScene({ message: e.target.value })
                              }
                            />
                          </label>
                        )}
                        <details className="advanced" ref={extra}>
                          <summary>
                            Glyphs and motion
                            <Icon name="add" size={15} />
                          </summary>
                          {p.controls.slice(2).map((q) => (
                            <Range
                              key={q.key}
                              label={q.label}
                              value={edit.values[q.key] ?? q.default}
                              min={q.min}
                              max={q.max}
                              step={q.step}
                              unit={q.unit}
                              resetValue={q.default}
                              onChange={(v) =>
                                changeScene({
                                  values: { ...edit.values, [q.key]: v },
                                })
                              }
                            />
                          ))}{" "}
                          {p.id === "image" && (
                            <label className="field">
                              Custom glyph ramp
                              <input
                                maxLength={82}
                                placeholder="Scene default"
                                value={edit.glyphRamp ?? ""}
                                onChange={(e) =>
                                  changeScene({
                                    glyphRamp: e.target.value.replace(
                                      /[^ -~]/g,
                                      "",
                                    ),
                                  })
                                }
                              />
                              <small>
                                Enter characters from light to dense.
                              </small>
                            </label>
                          )}
                          <Range
                            label="Character columns"
                            min={45}
                            max={Math.max(170, p.columns)}
                            step={1}
                            value={edit.columns}
                            onChange={(v) => changeScene({ columns: v })}
                          />
                          <label className="field">
                            Scene seed
                            <input
                              type="number"
                              min={0}
                              max={99999}
                              value={edit.seed}
                              onChange={(e) =>
                                changeScene({
                                  seed: Math.min(
                                    99999,
                                    Math.max(0, Math.round(+e.target.value)),
                                  ),
                                })
                              }
                            />
                          </label>
                          <div className="lock-list">
                            <span className="field-caption">
                              Lock during randomization
                            </span>
                            {p.controls.map((q) => (
                              <label className="check" key={q.key}>
                                <input
                                  type="checkbox"
                                  checked={edit.locked.includes(q.key)}
                                  onChange={(e) =>
                                    changeScene({
                                      locked: e.target.checked
                                        ? [...edit.locked, q.key]
                                        : edit.locked.filter(
                                            (k) => k !== q.key,
                                          ),
                                    })
                                  }
                                />
                                {q.label}
                              </label>
                            ))}
                          </div>
                          <button className="text-button" onClick={randomize}>
                            <Icon name="shuffle" size={15} />
                            Randomize unlocked controls
                          </button>
                          <button
                            className="text-button"
                            onClick={() => {
                              const def = freshScene(p.id, motionVersion);
                              changeScene({
                                ...def,
                                values: { ...def.values, ...p.variationValues },
                                palette: p.palettes.length > 1 ? 1 : 0,
                              });
                              setToast(p.variation + " applied.");
                            }}
                          >
                            Apply {p.variation}
                          </button>
                          <button
                            className="text-button"
                            onClick={() => changeScene(freshScene(p.id, motionVersion))}
                          >
                            <Icon name="reset" size={14} />
                            Restore scene defaults
                          </button>
                        </details>
                      </>
                    )}
                  </div>
                  <div className="inspector-footer">
                    <button
                      className="save-variation"
                      onClick={() => openModal("variation")}
                    >
                      <Icon name="bookmark" size={15} />
                      Save variation
                    </button>
                    <span>On this device</span>
                  </div>
                </InspectorFrame>
              </div>
              <div className="workspace-footer">
                <span>
                  <Icon name="screen" size={14} />
                  Output
                </span>
                <span>
                  {outputSizeW} × {outputSizeH}
                  <b aria-hidden="true">·</b>
                  {project.fps} fps<b aria-hidden="true">·</b>
                  {edit.columns} columns
                </span>
              </div>
              <SceneRack
                scenes={studioScenes}
                artworkFrame={project.artworkFrame}
                active={p.id}
                onSelect={selectScene}
                importing={importingImage}
                onImport={() => chooseImage()}
              />
            </div>
            <DrawingSequence
              key={p.id}
              config={cfg}
              suspended={modal !== null}
            />
          </>
        )}
      </main>
      <input
        type="file"
        hidden
        accept="image/*"
        ref={imageInput}
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          void importImage(file, replacingImage.current);
        }}
      />
      {modal === "ink" && (
        <InkScoreEditor config={cfg} audio={audio} onApply={applyInkScore} onClose={closeReview} />
      )}
      {modal === "source" && (
        <SourceReader
          projectTitle={project.name}
          version={motionVersion}
          highlight={project.codeHighlight}
          colors={highlightColors}
          audio={audio}
          duration={project.duration}
          processingSpeed={cfg.processingSpeed}
          revealStyle={revealStyle}
          id={p.id}
          blocks={readable}
          sourceMode={project.codeMode}
          fixedBlock={edit.fixedBlock}
          canUse={!stale}
          valuesAt={time => audio.modulateValues(edit.values, p.controls, time)}
          onClose={() => setModal(null)}
          onUse={(i) => {
            const old = projectRef.current;
            update({
              codeMode: "fixed",
              includeCode: true,
              scenes: { ...old.scenes, [p.id]: { ...edit, fixedBlock: i } },
            });
            setModal(null);
            setInspector("code");
            setView("output");
            setMobile(null);
            returnToArtwork();
          }}
        />
      )}
      {modal === "export" && (
        <ExportDialog
          config={cfg}
          audio={audio}
          imageLoading={project.id === "image" && !image && !missingImage}
          missingImage={missingImage}
          onReplaceImage={() => chooseImage(true)}
          project={project}
          actionCue={cue}
          initialCue={exportCue}
          update={update}
          time={audio.currentTime()}
          onSaveEdit={() => openModal("variation")}
          onEditCut={() => {
            restoreTransport.current = null;
            setModal(null);
            setTab("studio");
            setMobile(null);
            setCutOpen(true);
            requestAnimationFrame(() => {
              const target = document.querySelector<HTMLInputElement>(".cut-start");
              target?.focus({ preventScroll: true });
              target?.scrollIntoView({ block: "nearest", behavior: "instant" });
            });
          }}
          onClose={closeReview}
        />
      )}
      {(modal === "rename" || modal === "variation" || modal === "upgrade") && (
        <Dialog
          title={modal === "rename" ? "Rename project" : modal === "upgrade" ? "Make enhanced copy" : "Save variation"}
          onClose={() => {
            if (!savingVariation) setModal(null);
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim()) return;
              if (modal !== "rename") void saveVariation();
              else {
                const name = draft.trim();
                update({ name, presetTitle: name === p.name });
                setModal(null);
              }
            }}
          >
            <label className="field">
              {modal === "rename" ? "Project name" : "Variation name"}
              <input
                autoFocus
                aria-describedby={
                  modal !== "rename" ? "variation-help" : undefined
                }
                maxLength={60}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                required
              />
            </label>
            {modal === "rename" && !project.presetTitle && (
              <button className="text-button restore-preset-name" type="button"
                onClick={() => { update({ name: p.name, presetTitle: true }); setModal(null); }}>
                Use preset title · {p.name}
              </button>
            )}
            {modal !== "rename" && (
              <>
                <p id="variation-help" className="variation-help">
                  {modal === "upgrade"
                    ? "Open a new variation with the enhanced motion, your palette and audio settings. Your original saved variation keeps its own motion."
                    : "Your browser saves this scene, its settings and audio cues on this device. Open Presets → Saved to revisit it or export a backup."}
                </p>
                {variationError && (
                  <p role="alert" className="variation-feedback error">
                    {variationError}
                  </p>
                )}
              </>
            )}
            <div className="dialog-footer">
              <button
                type="button"
                className="outline"
                disabled={savingVariation}
                onClick={() => setModal(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="primary"
                disabled={savingVariation || !draft.trim()}
              >
                {savingVariation ? "Saving…" : modal === "upgrade" ? "Save and open copy" : "Save"}
              </button>
            </div>
          </form>
        </Dialog>
      )}
      {toast && (
        <div role="status" className="toast">
          <Icon name="save" size={16} />
          {toast}
        </div>
      )}
    </>
  );
}

function activeProjectKey() {
  return new URLSearchParams(location.search).has("build") && runningBuild
    ? "project-build:" + runningBuild
    : "project-current";
}

function currentSceneEdit(id: string, edit?: SceneEdit): SceneEdit {
  if (!edit) return freshScene(id);
  const motionVersion = sceneMotionVersion(id, edit.motionVersion ?? 1);
  const revision = getSourceRevision(id, getSourceBlocks(id, motionVersion, edit.revealStyle));
  if (edit.revision === revision && edit.build === runningBuild) return edit;
  return { ...freshScene(id, motionVersion, edit.revealStyle), ...edit, motionVersion, revision, build: runningBuild };
}

export async function loadApp() {
  const [current, legacy, library] = await Promise.all([
    readStored<Project>(activeProjectKey()).catch(() => undefined),
    readStored<Project>("project").catch(() => undefined),
    readVariations().then(
      (items) => ({ items, error: "" }),
      () => ({ items: [], error: libraryReadError }),
    ),
  ]);
  const saved = {
    initialVariations: library.items,
    initialLibraryError: library.error,
  };
  const project = current ?? legacy;
  if (!project) return { initial: undefined, ...saved };
  const draft = project.scenes[project.id];
  try {
    await prepareScene(project.id, draft ? draft.motionVersion ?? 1 : 2);
  } catch {
    throw new SceneLoadError();
  }
  // Other scenes retain their saved settings and migrate on first use. Reopening
  // a draft only needs the artwork and listing of the scene on the monitor.
  const active = currentSceneEdit(project.id, draft);
  if (project.build !== runningBuild || active !== draft) {
    // Retain the previous renderer's draft at its explicit archive URL.
    if (project.build)
      await saveStored("project-build:" + project.build, project).catch(
        () => {},
      );
    const scenes = { ...project.scenes, [project.id]: active };
    return { initial: { ...project, scenes, build: runningBuild }, ...saved };
  }
  return { initial: project, ...saved };
}
