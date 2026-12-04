import { Fragment, useEffect, useLayoutEffect, useRef, useState, useId } from "react";
import type { CSSProperties, ReactNode } from "react";
import { renderArt, getPreset, presets } from "./art";
import { coverTimes } from "./art/coverTimes";
import { prepareArtwork } from "./art/portraitRenderers";
import { inkRelease } from "./art/inkScore";
import { frameCoverBackground, type ArtworkFrame } from "./art/artworkFrame";
import { catalogueAnchor, collectionNames, shelves, type GalleryShelf } from "./art/collections";
import { sceneDirections, type ActionCue } from "./actionCues";
import { Icon } from "./Icons";
import { PunchTape } from "./PunchTape";
import { ratioLabel, timeLabel } from "./project";
import { getFrameSize, type Aspect } from "./export";
import type { Project, SceneEdit } from "./project";
import type { SavedVariation } from "./variations/library";
import { BackupControls } from "./variations/BackupControls";
import { FilmCutEditor } from "./FilmCutEditor";
import { getFilmRange, type SavedFilmRange } from "./filmRange";
import { GalleryPlayback } from "./galleryPlayback";
import "./gallery.css";
import type { useStudioAudio } from "./audio";
export type AudioController = ReturnType<typeof useStudioAudio>;

export function Dialog({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const opener = document.activeElement;
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      aria-labelledby={titleId}
      ref={ref}
      className={"dialog " + (wide ? "wide" : "")}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const box = ref.current.getBoundingClientRect();
          if (
            e.clientX < box.left ||
            e.clientX > box.right ||
            e.clientY < box.top ||
            e.clientY > box.bottom
          )
            onClose();
        }
      }}
    >
      <div className="dialog-heading">
        <h2 id={titleId}>{title}</h2>
        <button
          className="icon-button"
          onClick={onClose}
          aria-label="Close dialog"
        >
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
  resetValue,
  descriptionId,
}: {
  resetValue?: number;
  descriptionId?: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const cancelled = useRef(false);
  const digits = (String(step).split(".")[1] ?? "").length;
  const rangeId = useId();
  return (
    <div className="range-control">
      <div className="range-heading">
        <label htmlFor={rangeId}>{label}</label>
        <span className="range-end">
          {resetValue !== undefined && value !== resetValue && (
            <button
              className="single-reset"
              title={"Reset " + label}
              aria-label={"Reset " + label}
              onClick={() => onChange(resetValue)}
            >
              <Icon name="reset" size={12} />
            </button>
          )}
          <label>
            <input
              className="number-value"
              aria-label={label + " value"}
              type="number"
              min={min}
              max={max}
              step={step}
              value={draft ?? Number(value.toFixed(digits))}
              onFocus={(event) => {
                setDraft(String(Number(value.toFixed(digits))));
                event.currentTarget.select();
              }}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
                if (event.key === "Escape") {
                  event.preventDefault();
                  cancelled.current = true;
                  event.currentTarget.blur();
                }
              }}
              onBlur={(event) => {
                const raw = event.currentTarget.valueAsNumber;
                if (!cancelled.current && Number.isFinite(raw)) {
                  const snapped = min + Math.round((raw - min) / step) * step;
                  const next = Number(
                    Math.max(min, Math.min(max, snapped)).toFixed(digits),
                  );
                  if (next !== value) onChange(next);
                }
                cancelled.current = false;
                setDraft(null);
              }}
            />
            {unit}
          </label>
        </span>
      </div>
      <input
        className="range-line"
        type="range"
        id={rangeId}
        min={min}
        max={max}
        step={step}
        value={value}
        aria-describedby={descriptionId}
        aria-valuetext={unit ? value + unit : undefined}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ "--filled": (100 * (value - min)) / (max - min) + "%" } as CSSProperties}
      />
    </div>
  );
}
export function Thumbnail({
  id,
  artworkFrame,
  edit,
  imageData,
  aspect,
  position,
  duration,
  preview,
  playback,
  coverFormat = "gallery",
  live = true,
}: {
  id: string;
  artworkFrame?: ArtworkFrame;
  edit?: SceneEdit;
  imageData?: string;
  aspect?: Aspect;
  position?: number;
  duration?: number;
  preview?: SavedVariation["preview"];
  playback: GalleryPlayback;
  coverFormat?: "gallery" | "strip";
  live?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLSpanElement>(null);
  const clock = useRef({ id, elapsed: 0 });
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);
  const [missingCover, setMissingCover] = useState("");
  const imageFrame = id === "image" && aspect ? getFrameSize(aspect) : null;
  const factoryTime = !edit && !imageData ? coverTimes[id] : undefined;
  const coverUrl = factoryTime !== undefined
    ? `${import.meta.env.BASE_URL}covers/${id}-${coverFormat}.webp`
    : "";
  const hasCover = Boolean(coverUrl) && coverUrl !== missingCover;
  const needsCanvas = live || !hasCover;
  const renderLive = needsCanvas && near;
  useEffect(() => {
    if (!frame.current || !needsCanvas) return;
    return playback.watchWindow(frame.current, setNear);
  }, [needsCanvas, playback]);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (clock.current.id !== id) clock.current = { id, elapsed: 0 };
    const elapsedOnEntry = clock.current.elapsed;
    let cancelled = false;
    let picture: HTMLImageElement | undefined;
    let requestedImage = false,
      unavailable = false;
    setFailed(false);
    const preset = getPreset(id, edit ? edit.motionVersion ?? 1 : 2);
    const values =
      preview?.values ??
      edit?.values ??
      Object.fromEntries(preset.controls.map((q) => [q.key, q.default]));
    const coverTime = factoryTime ?? (id === "rose" ? 16 : 8);
    let awaitingArtwork = false;
    const detach = playback.attach(canvas, !edit, (elapsed) => {
      if (unavailable) return;
      if (awaitingArtwork) return;
      const loading = prepareArtwork(id);
      if (loading) {
        awaitingArtwork = true;
        void loading.then(() => {
          awaitingArtwork = false;
          if (!cancelled) playback.invalidate(canvas);
        }, () => {
          unavailable = true;
          if (!cancelled && !hasCover) setFailed(true);
        });
        return;
      }
      clock.current.elapsed = elapsedOnEntry + elapsed;
      if (imageData && !picture) {
        if (requestedImage) return;
        requestedImage = true;
        const image = new Image();
        image.src = imageData;
        void image.decode().then(
          () => {
            if (cancelled) return;
            picture = image;
            playback.invalidate(canvas);
          },
          () => {
            if (!cancelled) setFailed(true);
          },
        );
        return;
      }
      try {
        renderArt(canvas, {
          id,
          artworkFrame,
          compactFrame: true,
          motionVersion: edit ? edit.motionVersion ?? 1 : 2,
          time: edit ? (position ?? coverTime) : coverTime + clock.current.elapsed,
          duration,
          processingSpeed: edit?.processingSpeed,
          inkScore: edit?.inkScore,
          revealStyle: edit?.revealStyle,
          revealReverse: edit?.revealReverse,
          values,
          audio: preview?.audio,
          palette: edit?.palette ?? 0,
          seed: edit?.seed ?? 8,
          columns: edit?.columns ?? preset.columns,
          message: edit?.message,
          image: picture,
          glyphRamp: edit?.glyphRamp,
          colorOverrides: edit?.colorOverrides,
        });
      } catch {
        unavailable = true;
        setFailed(true);
      }
    });
    return () => {
      cancelled = true;
      detach();
    };
  }, [id, artworkFrame, edit, imageData, position, duration, preview, playback, factoryTime, renderLive]);
  return (
    <span
      ref={frame}
      className={"thumbnail-frame" + (imageFrame ? " image-mat" : "")}
      data-artwork-frame={artworkFrame ?? "bleed"}
      data-cover={hasCover || undefined}
      style={imageFrame ? { "--frame-ratio": imageFrame[0] / imageFrame[1] } as CSSProperties : undefined}
    >
      {hasCover && (
        <img
          className="thumbnail-cover"
          alt=""
          src={coverUrl}
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setMissingCover(coverUrl)}
        />
      )}
      {renderLive && (
        <canvas
          width={1}
          height={1}
          aria-label={getPreset(id).name + " artwork"}
          ref={ref}
        />
      )}
      {failed && <span className="thumbnail-error">Preview unavailable</span>}
    </span>
  );
}

const collection = presets.filter((preset) => preset.id !== "image");
const cartridgeFrames = new GalleryPlayback();
export function coverFrameStyle(frame: ArtworkFrame | undefined, format: "gallery" | "strip") {
  const background = frameCoverBackground(frame, format);
  return background ? { "--cover-background": background } as CSSProperties : undefined;
}
const sceneShelves = new Map(Object.entries(shelves).flatMap(([name, shelf]) =>
  shelf.studies.map(study => [study.id, name] as const),
));

function searchText(value: string) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/['’]/g, "").replace(/&/g, " and ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function cardPalette(id: string, edit?: SceneEdit) {
  const scene = getPreset(id, edit ? edit.motionVersion ?? 1 : 2);
  const palette = scene.palettes[edit?.palette ?? 0] ?? scene.palettes[0];
  const colors = palette.colors.map((color, i) => edit?.colorOverrides?.[i] || color);
  const customized = colors.some((color, i) => color.toLowerCase() !== palette.colors[i].toLowerCase());
  return { colors, name: customized ? "Custom palette" : palette.name };
}

function savedFilmDetails(saved: SavedVariation) {
  const { aspect, duration, fps } = saved.composition ?? {};
  const range = duration && getFilmRange(saved.edit.filmRange, duration, fps ?? saved.edit.filmRange?.fps ?? 30);
  const length = range ? Number(range.duration.toFixed(2)) + (range.isWhole ? " s" : " s cut") : "";
  const score = saved.edit.inkScore;
  const details = [length, aspect && ratioLabel[aspect]];
  if (score?.cues.length) {
    const count = score.cues.length;
    details.push(score.enabled ? count + (count === 1 ? " ink cue" : " ink cues") : "Ink Score off");
  }
  return details.filter(Boolean).join(" · ");
}

function StudioImprint() {
  return <span className="studio-imprint" aria-hidden="true">Teleprint Studio</span>;
}

export function SceneCartridge({
  id,
  artworkFrame,
  selected = false,
  onSelect,
  tabIndex,
}: {
  id: string;
  artworkFrame: ArtworkFrame;
  selected?: boolean;
  onSelect: (id: string) => void;
  tabIndex?: number;
}) {
  const scene = getPreset(id);
  const index = collection.indexOf(scene) + 1;
  return (
    <button
      type="button"
      className="scene-cartridge"
      data-scene={id}
      tabIndex={tabIndex}
      aria-pressed={selected}
      aria-label={scene.name}
      title={scene.name + " · " + scene.category}
      onClick={() => onSelect(id)}
    >
      <span className="cartridge-stock">
        <span className="cartridge-selvage">
          <StudioImprint />
          <span className="cartridge-number" aria-hidden="true">{String(index).padStart(2, "0")}</span>
        </span>
        <Thumbnail id={id} artworkFrame={artworkFrame} playback={cartridgeFrames} coverFormat="strip" live={false} />
        <span className="cartridge-caption">
          <span className="cartridge-title">{scene.name}</span>
          {selected && <span className="cartridge-selection" aria-hidden="true"><Icon name="save" size={12} /></span>}
        </span>
      </span>
    </button>
  );
}

function CatalogueCard({
  id,
  playback,
  selected,
  saved,
  live,
  view,
  artworkFrame,
  onOpen,
}: {
  id: string;
  playback: GalleryPlayback;
  selected?: boolean;
  saved?: SavedVariation;
  live?: boolean;
  view: GalleryView;
  artworkFrame?: ArtworkFrame;
  onOpen: () => void;
}) {
  const scene = getPreset(id);
  const index = collection.indexOf(scene) + 1;
  const title = saved?.name ?? scene.name;
  const detailId = useId();
  const { colors, name: paletteName } = cardPalette(id, saved?.edit);
  const filmDetails = saved && savedFilmDetails(saved);
  const selectionLabel = selected ? " · In editor" : "";
  return (
    <button
      type="button"
      className="plate catalogue-card"
      data-current={selected || undefined}
      id={saved ? "variation-" + saved.key : catalogueAnchor(id)}
      onClick={onOpen}
      aria-label={title + selectionLabel}
      aria-describedby={[detailId + "-category", filmDetails && detailId + "-film", view === "index" && detailId + "-story", detailId + "-palette"].filter(Boolean).join(" ")}
      title={saved ? "Open " + title : scene.description}
    >
      <span className="catalogue-stock">
        <span className="catalogue-selvage">
          <StudioImprint />
          <span className="catalogue-serial">
            {index ? String(index).padStart(2, "0") : "IMG"}
          </span>
        </span>
        <span className="catalogue-face">
          <span className="catalogue-window">
            <Thumbnail
              id={id}
              edit={saved?.edit}
              imageData={saved?.imageData}
              aspect={saved?.composition?.aspect}
              position={saved?.position}
              duration={saved?.composition?.duration}
              preview={saved?.preview}
              playback={playback}
              live={live}
              coverFormat={view === "index" ? "strip" : "gallery"}
              artworkFrame={saved ? saved.composition?.artworkFrame : artworkFrame}
            />
          </span>
          {view === "cards" && <PunchTape text={title} />}
        </span>
        <span className="catalogue-caption">
          <strong>{title}</strong>
          <span className="catalogue-meta">
            <span className="catalogue-category" id={detailId + "-category"}>
              {saved ? scene.name : scene.category}
            </span>
            {selected && (
              <span className="catalogue-loaded">
                <Icon name="save" size={12} /> In editor
              </span>
            )}
          </span>
          {filmDetails && <span className="catalogue-film" id={detailId + "-film"}>{filmDetails}</span>}
        </span>
        {view === "index" && <span className="catalogue-story" id={detailId + "-story"}>{scene.description}</span>}
        <span className="catalogue-palette" title={paletteName}>
          <span className="catalogue-chipline" aria-hidden="true">
            {colors.map((color, i) => <i key={i} style={{ backgroundColor: color }} />)}
          </span>
          <span id={detailId + "-palette"}>{paletteName}</span>
        </span>
        {view === "index" && <span className="catalogue-open" aria-hidden="true"><Icon name="arrow" size={15} /></span>}
      </span>
    </button>
  );
}

type GalleryView = "cards" | "index";
const galleryViewKey = "teleprint/gallery-view";
let returnToPlate: { shelf: GalleryShelf; query: string; id: string; top: number } | undefined;

export function Gallery({
  filter,
  onShelf,
  variations,
  libraryError,
  selectedId,
  onImport,
  onSelect,
  onVariation,
  onDelete,
  onRequestScene,
  artworkFrame,
  artworkLayoutControl,
}: {
  filter: GalleryShelf;
  onShelf: (shelf: GalleryShelf) => void;
  variations: SavedVariation[];
  libraryError: string;
  selectedId?: string;
  onImport: (items: SavedVariation[]) => Promise<number>;
  onSelect: (id: string) => void;
  onVariation: (v: SavedVariation) => void;
  onDelete: (v: SavedVariation) => Promise<void>;
  onRequestScene: (idea: string) => void;
  artworkFrame?: ArtworkFrame;
  artworkLayoutControl?: ReactNode;
}) {
  const [returnPlace] = useState(() => returnToPlate?.shelf === filter && !location.hash.startsWith("#preset-") ? returnToPlate : undefined);
  const restored = useRef(false);
  const [query, setQuery] = useState(returnPlace?.query ?? "");
  const [view, setView] = useState<GalleryView>(() => {
    try { return localStorage.getItem(galleryViewKey) === "index" ? "index" : "cards"; }
    catch { return "cards"; }
  });
  const search = useRef<HTMLInputElement>(null);
  const allScenes = useRef<HTMLButtonElement>(null);
  const collectionPicker = useRef<HTMLSelectElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const [playback] = useState(() => new GalleryPlayback());
  const [playing, setPlaying] = useState(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    try {
      return sessionStorage.getItem("glyph-studio/gallery-paused") !== "true";
    } catch {
      return true;
    }
  });
  const [livePreviews, setLivePreviews] = useState(playing);
  useEffect(() => {
    playback.setPlaying(playing);
  }, [playing, playback]);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => {
      if (media.matches) setPlaying(false);
    };
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  function togglePreviews() {
    if (!playing) setLivePreviews(true);
    setPlaying(!playing);
    try {
      sessionStorage.setItem("glyph-studio/gallery-paused", String(playing));
    } catch {
      /* The toggle still applies to this open gallery. */
    }
  }
  function changeView(next: GalleryView) {
    setView(next);
    try { localStorage.setItem(galleryViewKey, next); }
    catch { /* The choice still works with storage disabled. */ }
  }
  function openPlate(id: string, open: () => void) {
    returnToPlate = { shelf: filter, query, id, top: window.scrollY };
    open();
  }
  const savedView = filter === "Saved";
  const coverStyle = savedView ? undefined : coverFrameStyle(artworkFrame, view === "cards" ? "gallery" : "strip");
  const terms = searchText(query).split(" ").filter(Boolean);
  function matchesScene(id: string, variation?: SavedVariation) {
    if (!terms.length) return true;
    const scene = getPreset(id);
    const palettes = variation ? [cardPalette(id, variation.edit).name] : scene.palettes.map(p => p.name);
    const score = variation?.edit.inkScore?.cues.length ? "Ink Score" : "";
    const text = searchText([variation?.name, variation?.projectTitle, score, scene.name, catalogueAnchor(id).slice(7), scene.category,
      scene.description, scene.unfolding, sceneDirections[id]?.title, sceneShelves.get(id), ...palettes].filter(Boolean).join(" "));
    return terms.every((term) => text.includes(term));
  }
  const edition = filter === "All scenes" || filter === "Saved" ? undefined : shelves[filter];
  const showChapters = filter === "Duets & Solos";
  const visibleScenes = savedView ? [] : collection.filter((scene) =>
    (!edition || edition.studies.some((study) => study.id === scene.id)) && matchesScene(scene.id),
  );
  const visibleVariations = savedView ? variations.filter((v) => matchesScene(v.scene, v)) : [];
  const count = savedView ? visibleVariations.length : visibleScenes.length;
  const searching = terms.length > 0 && (!savedView || variations.length > 0);
  useLayoutEffect(() => {
    if (!returnPlace || restored.current || returnPlace.shelf !== filter) return;
    const card = document.getElementById(returnPlace.id);
    if (!card) return;
    restored.current = true;
    returnToPlate = undefined;
    const frame = requestAnimationFrame(() => {
      window.scrollTo({ top: returnPlace.top, behavior: "instant" });
      card.focus({ preventScroll: true });
      if (card.getBoundingClientRect().bottom <= 0 || card.getBoundingClientRect().top >= window.innerHeight)
        card.scrollIntoView({ block: "center", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [returnPlace, filter, count]);
  useLayoutEffect(() => {
    const lanes = rail.current;
    const current = lanes?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (!lanes || !current) return;
    const keepSelectedInView = () => {
      const box = current.getBoundingClientRect();
      const viewport = lanes.getBoundingClientRect();
      if (box.left < viewport.left) lanes.scrollLeft += box.left - viewport.left - 8;
      else if (box.right > viewport.right) lanes.scrollLeft += box.right - viewport.right + 8;
    };
    keepSelectedInView();
    const resize = new ResizeObserver(keepSelectedInView);
    resize.observe(lanes);
    return () => resize.disconnect();
  }, [filter]);
  function changeShelf(next: GalleryShelf) {
    if ((next === "Saved") !== savedView) setQuery("");
    setConfirmRemove(null);
    onShelf(next);
  }
  function clearSearch() {
    setQuery("");
    search.current?.focus();
  }
  function focusCollection() {
    if (allScenes.current?.offsetWidth) allScenes.current.focus();
    else collectionPicker.current?.focus();
  }
  function shelfSize(name: GalleryShelf) {
    if (name === "All scenes") return collection.length;
    return name === "Saved" ? variations.length : shelves[name].studies.length;
  }
  async function removeVariation(v: SavedVariation) {
    if (removing) return;
    const index = visibleVariations.findIndex(item => item.key === v.key);
    const neighbor = visibleVariations[index + 1] ?? visibleVariations[index - 1];
    setRemoving(true);
    try {
      await onDelete(v);
    } finally {
      setRemoving(false);
      setConfirmRemove(null);
      requestAnimationFrame(() => {
        const card = document.getElementById("variation-" + (neighbor?.key ?? v.key));
        if (card) card.focus();
        else focusCollection();
      });
    }
  }
  const heading = savedView ? "Saved variations" : filter === "All scenes" ? "Scene collection" : filter;
  return (
    <section className="gallery catalogue" id="scene-collection" aria-labelledby="collection-heading">
      <div className="catalogue-masthead">
        <div>
          <h1 id="collection-heading">{heading}</h1>
          {edition && <p className="catalogue-subtitle">{edition.subtitle}</p>}
        </div>
        <PunchTape orientation="horizontal" text={heading} />
      </div>
      <label className="catalogue-picker">
        <span>Collection</span>
        <span className="catalogue-picker-value">
          <select aria-label="Choose collection" ref={collectionPicker} value={filter} onChange={event => changeShelf(event.target.value as GalleryShelf)}>
            {collectionNames.map(name => <option key={name} value={name}>{name} · {shelfSize(name)}</option>)}
          </select>
          <Icon name="chevron" size={14} />
        </span>
      </label>
      <div className="catalogue-filters" role="group" aria-label="Collections" ref={rail}
        onKeyDown={event => {
          const buttons = [...event.currentTarget.querySelectorAll("button")];
          const index = buttons.indexOf(event.target as HTMLButtonElement);
          if (index < 0) return;
          const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
          const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : step ? (index + step + buttons.length) % buttons.length : -1;
          if (next < 0) return;
          event.preventDefault();
          buttons[next].focus();
        }}>
        {collectionNames.map(name => (
          <button type="button" key={name} ref={name === "All scenes" ? allScenes : undefined}
            aria-pressed={filter === name} onClick={() => changeShelf(name)}>
            {name === "Saved" && <Icon name="bookmark" size={14} />}
            {name} <small>{shelfSize(name)}</small>
          </button>
        ))}
      </div>
      <div className="catalogue-tools">
        {(!savedView || variations.length > 0) && (
          <div className="catalogue-search" role="search" aria-label="Collection search">
            <Icon name="search" size={16} />
            <input
              ref={search}
              type="search"
              aria-label={savedView ? "Search saved variations" : "Search scenes"}
              placeholder={savedView ? "Search variations" : "Search scenes"}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && query) {
                  event.preventDefault();
                  clearSearch();
                }
              }}
            />
            {query && (
              <button type="button" aria-label="Clear search" onClick={clearSearch}>
                <Icon name="close" size={14} />
              </button>
            )}
          </div>
        )}
        {!savedView && artworkLayoutControl && <div className="catalogue-artwork-layout">{artworkLayoutControl}</div>}
        {(!savedView || variations.length > 0) && (
          <div className="catalogue-view-control">
            <span className="catalogue-control-label">Gallery view</span>
            <div role="group" aria-label="Gallery view" className="catalogue-view">
              {(["cards", "index"] as const).map(mode => (
                <button key={mode} type="button" title={mode === "cards" ? "Card view" : "Index view"}
                  aria-label={mode === "cards" ? "Card view" : "Index view"} aria-pressed={mode === view}
                  onClick={() => changeView(mode)}>
                  <Icon name={mode === "cards" ? "grid" : "list"} size={15} />
                  <span>{mode === "cards" ? "Cards" : "Index"}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {!savedView && (
          <button
            className="catalogue-motion"
            type="button"
            onClick={togglePreviews}
            aria-label={playing ? "Pause gallery previews" : "Play gallery previews"}
          >
            <Icon name={playing ? "pause" : "play"} size={14} />
            <span>{playing ? "Pause previews" : "Play previews"}</span>
          </button>
        )}
      </div>
      <p className="catalogue-result-count" role="status" aria-atomic="true">
        {searching && (count === 1 ? "1 match" : count + " matches")}
      </p>
      {filter === "Saved" && (
        <BackupControls
          count={variations.length}
          error={libraryError}
          onImport={onImport}
        />
      )}
      <div className="catalogue-grid" data-view={view} data-chapters={showChapters || undefined} style={coverStyle}>
        {!savedView
          ? visibleScenes.map((p,index) => (
            <Fragment key={p.id}>
              {showChapters && p.category !== visibleScenes[index-1]?.category && (
                <h2 className="catalogue-chapter">{p.category === "Romance" ? "Duets" : "Solos"}</h2>
              )}
              <CatalogueCard
                id={p.id}
                playback={playback}
                live={livePreviews}
                view={view}
                artworkFrame={artworkFrame}
                selected={selectedId === p.id}
                onOpen={() => openPlate(catalogueAnchor(p.id), () => onSelect(p.id))}
              />
            </Fragment>
            ))
          : visibleVariations.map((v) => (
              <div className="saved-plate" key={v.key}>
                <CatalogueCard
                  id={v.scene}
                  playback={playback}
                  saved={v}
                  view={view}
                  onOpen={() => openPlate("variation-" + v.key, () => onVariation(v))}
                />
                {confirmRemove === v.key ? (
                  <div
                    className="variation-removal"
                    role="group"
                    aria-label={"Remove " + v.name}
                  >
                    <span>Remove from this device?</span>
                    <button
                      className="small-link"
                      disabled={removing}
                      onClick={() => void removeVariation(v)}
                    >
                      Remove
                    </button>
                    <button
                      className="small-link"
                      autoFocus
                      disabled={removing}
                      onClick={() => {
                        setConfirmRemove(null);
                        requestAnimationFrame(() => document.getElementById("remove-" + v.key)?.focus());
                      }}
                    >
                      Keep
                    </button>
                  </div>
                ) : (
                  <button
                    className="small-link"
                    id={"remove-" + v.key}
                    aria-label={"Remove " + v.name}
                    onClick={() => setConfirmRemove(v.key)}
                  >
                    Remove variation
                  </button>
                )}
              </div>
            ))}
      </div>
      {searching && count === 0 && (
        <div className="catalogue-empty">
          <h2>{savedView ? "No matching variations" : "No matching scenes"}</h2>
          {!savedView && filter !== "All scenes" && (
            <button className="catalogue-return" onClick={() => {
              changeShelf("All scenes");
              search.current?.focus();
            }}>
              Search all scenes <Icon name="arrow" size={14} />
            </button>
          )}
          <button className="catalogue-return" onClick={clearSearch}>
            Clear search <Icon name="arrow" size={14} />
          </button>
          {!savedView && <button className="catalogue-return" id="request-missing-scene"
            onClick={() => openPlate("request-missing-scene", () => onRequestScene(query.trim()))}>
            Request this scene <Icon name="letter" size={15} />
          </button>}
        </div>
      )}
      {filter === "Saved" && !libraryError && !variations.length && (
        <div className="catalogue-empty">
          <h2>No saved variations yet</h2>
          <p>Open a scene, adjust it, then choose <strong>Save variation</strong> in the editor.</p>
          <button className="catalogue-return" onClick={() => {
            onShelf("All scenes");
            focusCollection();
          }}>
            Browse scenes <Icon name="arrow" size={14} />
          </button>
        </div>
      )}
    </section>
  );
}
export function Transport({
  audio,
  project,
  openingSeconds,
  cue,
  onProof,
  onAudio,
  onEditScore,
  cutOpen, onCutOpen, onCutChange, onCutDragStart, onExport,
}: {
  audio: AudioController;
  project: Project;
  openingSeconds: number;
  cue?: ActionCue;
  onProof: () => void;
  onAudio: () => void;
  onEditScore: () => void;
  cutOpen: boolean;
  onCutOpen: (open: boolean) => void;
  onCutChange: (range?: SavedFilmRange) => void;
  onCutDragStart: () => void;
  onExport: () => void;
}) {
  const cv = useRef<HTMLCanvasElement>(null),
    track = useRef<HTMLDivElement>(null),
    stamp = useRef<HTMLOutputElement>(null),
    slider = useRef<HTMLInputElement>(null),
    marker = useRef<HTMLSpanElement>(null);
  const pausedPosition = audio.playing ? null : audio.currentTime();
  const [duration, setDuration] = useState(0);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const savedRange = project.scenes[project.id]?.filmRange;
  const score = project.scenes[project.id]?.inkScore;
  const cut = getFilmRange(savedRange, project.duration, project.fps);
  const lastFrameTime = (cut.totalFrames - 1) / project.fps;
  const visibleCues = score?.enabled ? score.cues.filter(item => item.time < lastFrameTime - 1e-7) : [];
  function playScore() {
    if (!visibleCues.length) return;
    const start = Math.max(0, Math.min(...visibleCues.map(item => item.time)) - 0.25);
    const end = Math.min(project.duration, Math.max(...visibleCues.map(item => item.time + item.hold + inkRelease)));
    audio.previewRange(start, end);
  }
  function previewAction() {
    if (!cue) return;
    const pose = Math.min(cue.event, project.duration - 1 / project.fps);
    audio.previewRange(cue.start, cue.end, reduced ? Math.max(0, pose) : undefined);
  }
  useLayoutEffect(() => {
    function updatePlayhead() {
      const time = Math.max(0, Math.min(project.duration, audio.currentTime()));
      const label = timeLabel(time);
      if (stamp.current) stamp.current.value = label;
      if (slider.current) {
        slider.current.value = String(time);
        slider.current.setAttribute("aria-valuetext", label);
      }
      if (marker.current) marker.current.style.left = (100 * time) / project.duration + "%";
    }
    updatePlayhead();
    if (pausedPosition !== null) return;
    let timer: number | undefined;
    const schedule = () => {
      window.clearInterval(timer);
      if (!document.hidden) {
        updatePlayhead();
        timer = window.setInterval(updatePlayhead, 50);
      }
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [audio.currentTime, pausedPosition, project.duration]);
  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setDuration(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const c = cv.current;
    if (!c || !duration) return;
    c.width = duration * 2;
    c.height = 70;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#a6cdbd";
    const bars = Math.floor(duration / 3);
    for (let i = 0; i < bars; i++) {
      const peak = Math.max(
        0,
        Math.min(
          1,
          audio.waveAt((i / Math.max(1, bars - 1)) * project.duration),
        ),
      );
      const ht = Math.max(2, peak * 68);
      ctx.fillRect(i * 6, 35 - ht / 2, 2.5, ht);
    }
  }, [
    duration,
    audio.waveform,
    audio.settings,
    project.duration,
    audio.selectedName,
  ]);
  return (
    <section className="transport" aria-label="Timeline">
      <div className="transport-left">
        <div className="transport-buttons">
          <button
            className="play-button"
            aria-label={audio.playing ? "Pause" : "Play"}
            onClick={() => {
              if (audio.playing) audio.pause();
              else void audio.play();
            }}
          >
            <Icon name={audio.playing ? "pause" : "play"} size={17} />
          </button>
          <button
            className="icon-button"
            title="Return to start"
            onClick={() => audio.seek(0)}
          >
            <Icon name="rewind" size={17} />
          </button>
          <button
            className="icon-button"
            disabled={!audio.wav}
            aria-label={audio.muted ? "Unmute audio" : "Mute audio"}
            onClick={() => audio.setMuted(!audio.muted)}
          >
            <Icon name={audio.muted ? "mute" : "volume"} size={17} />
          </button>
        </div>
        <div className="transport-time">
          <output ref={stamp} aria-live="off">{timeLabel(audio.currentTime())}</output>
          <span> / {timeLabel(project.duration)}</span>
        </div>
      </div>
      <div className="timeline-main">
        <div className="timeline-top">
          <span className="timeline-label">
            <span className="section-kicker">Timeline</span>
            <span className="opening-key">Opening · {Number(openingSeconds.toFixed(2))} s</span>
          </span>
          <button onClick={onAudio} className="track-name"
            aria-label={audio.selectedName ? "Audio settings for " + audio.selectedName : "Add audio"}
            title={audio.selectedName ? "Audio settings · " + audio.selectedName : "Add audio"}>
            <Icon name="audio" size={14} />
            <span>{audio.selectedName ?? "Add audio"}</span>
          </button>
        </div>
        <div className="wave" ref={track}>
          <span className="opening-band" aria-hidden="true"
            style={{ width: 100 * openingSeconds / project.duration + "%" }} />
          <canvas ref={cv} />
          {!cut.isWhole && <span className="wave-cut" aria-hidden="true" style={{
            left: (100 * cut.startFrame / cut.totalFrames) + "%",
            right: (100 * (1 - cut.endFrame / cut.totalFrames)) + "%",
          }} />}
          {visibleCues.length > 0 && <div className="wave-scores" aria-hidden="true">{visibleCues.map((item, index) => {
            const length = item.hold + inkRelease;
            return <span key={item.id} className="wave-score" style={{
              left: (100 * item.time / project.duration) + "%",
              width: (100 * length / project.duration) + "%",
              top: 3 + 5 * index,
              "--hold": (100 * item.hold / length) + "%",
            } as CSSProperties} />;
          })}</div>}
          {audio.markers.map((t) => (
            <i
              title={"Beat marker " + timeLabel(t)}
              className="beat-mark"
              key={t}
              style={{ left: (100 * t) / project.duration + "%" }}
            />
          ))}
          <span ref={marker} className="playhead" />
          <input
            ref={slider}
            type="range"
            aria-label="Seek timeline"
            min={0}
            max={project.duration}
            step={0.01}
            defaultValue={audio.currentTime()}
            onChange={(e) => audio.seek(Number(e.target.value))}
          />
          {cue && cue.status !== "lead-in" && (
            <button className="timeline-action-marker" type="button" tabIndex={-1}
              aria-label={cue.title + " at " + timeLabel(cue.event)}
              title={cue.title + " · " + timeLabel(cue.event)}
              style={{ left: (100 * cue.event) / project.duration + "%" }}
              onClick={previewAction} />
          )}
        </div>
        <div className="ruler">
          {[0, 0.25, 0.5, 0.75, 1].map((r) => (
            <span key={r}>{timeLabel(project.duration * r, false)}</span>
          ))}
        </div>
      </div>
      {score && score.cues.length > 0 && (
        <div className="timeline-score" role="group" aria-label="Ink Score cues">
          <button type="button" className="timeline-score-title" aria-haspopup="dialog" onClick={onEditScore}>
            <Icon name="edit" size={13} /> Ink Score{score.enabled ? "" : " · Off"}
          </button>
          {score.cues.map((item, index) => {
            const stamp = timeLabel(item.time);
            const outside = item.time > lastFrameTime + 1e-6;
            return <button type="button" className="timeline-score-cue" key={item.id} disabled={outside}
              title={outside ? "This cue falls after the end of the scene" : "Go to cue " + (index + 1)}
              aria-label={"Go to ink cue " + (index + 1) + " at " + stamp}
              onClick={() => { audio.pause(); audio.seek(item.time); }}>
              <b>{index + 1}</b>{stamp}
            </button>;
          })}
          {visibleCues.length > 0 && <button type="button" className="timeline-score-play" onClick={playScore}
            title="Play from just before the first cue through the last release">
            <Icon name="play" size={12} /> Play cues
          </button>}
        </div>
      )}
      {cue && (
        <div className="action-cue-row">
          <button type="button" className="action-cue-play" onClick={previewAction}
            aria-label={(reduced ? "Inspect action: " : "Preview action: ") + cue.title}>
            <Icon name={reduced ? "search" : "play"} size={13} />
            <span>{cue.title}</span>
          </button>
          <span className="action-cue-time">
            {cue.status === "lead-in" ? "Lead-in only" : timeLabel(cue.event)}
            {cue.status === "drawing" ? " · during opening" : ""}
          </span>
          <button type="button" className="action-cue-proof" onClick={onProof}
            aria-label={"Export action proof: " + cue.title}>
            <Icon name="film" size={13} /> {Number((cue.end - cue.start).toFixed(2))} s proof
          </button>
        </div>
      )}
      <FilmCutEditor saved={savedRange} fps={project.fps} duration={project.duration}
        audio={audio} cue={cue} open={cutOpen} onOpen={onCutOpen} onSave={onCutChange}
        onDragStart={onCutDragStart} onExport={onExport} />
    </section>
  );
}
