import { useEffect, useMemo, useRef, useState } from "react";
import { Dialog, type AudioController } from "./WorkspaceParts";
import { Icon, type IconName } from "./Icons";
import { composeFrame, exportFrameTime, getExportInkCues, getFrameSize, exportPNG, exportMP4 } from "./export";
import type { FrameConfig } from "./export";
import { download, ratioLabel, timeLabel } from "./project";
import type { Project } from "./project";
import type { ActionCue } from "./actionCues";
import { getFilmRange, playbackFrameAt } from "./filmRange";
import { getExportMode } from "./mediaService";
import "./instruments.css";
import "./exportDialog.css";

type Format = "mp4" | "proof" | "png";
const formats: { id: Format; label: string; icon: IconName }[] = [
  { id: "mp4", label: "Full video", icon: "film" },
  { id: "proof", label: "Proof clip", icon: "clock" },
  { id: "png", label: "PNG still", icon: "image" },
];

function fileName(project: string, format: Format, selected: boolean) {
  const base =
    project
      .trim()
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "")
      .slice(0, 65)
      .trim()
      .replace(/\.+$/, "") || "Artwork";
  return (
    base +
    (format === "proof" ? " proof.mp4" : format === "png" ? ".png" : selected ? " cut.mp4" : ".mp4")
  );
}

type OutputCheck = {
  key: string;
  mode: "local" | "browser";
  supported: boolean;
  reason?: string;
};

function useOutputCheck(still: boolean, aspect: Project["aspect"], fps: number, duration: number, sound: boolean) {
  const [attempt, setAttempt] = useState(0);
  const key = still ? "" : [aspect, fps, duration, sound, attempt].join("/");
  const [check, setCheck] = useState<OutputCheck | null>(null);
  useEffect(() => {
    if (!key) return;
    let active = true;
    async function checkDevice() {
      try {
        const mode = await getExportMode();
        if (!active) return;
        if (mode === "local") {
          setCheck({ key, mode, supported: true });
          return;
        }
        const { probeBrowserMP4 } = await import("./export/browserEncoder");
        const result = await probeBrowserMP4(aspect, fps, duration, sound);
        if (active) setCheck({ key, mode, ...result });
      } catch {
        if (active) setCheck({ key, mode: "browser", supported: false, reason: "The studio could not check video export on this device." });
      }
    }
    void checkDevice();
    return () => { active = false; };
  }, [key, aspect, fps, duration, sound]);
  return { check: key && check?.key === key ? check : null, retry: () => setAttempt(value => value + 1) };
}

function FilmReview({ file }: { file: Blob }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!open) return;
    const source = URL.createObjectURL(file);
    setUrl(source);
    return () => URL.revokeObjectURL(source);
  }, [file, open]);
  return (
    <details className="film-review" onToggle={e => {
      setOpen(e.currentTarget.open);
      if (!e.currentTarget.open) setUrl("");
    }}>
      <summary>Review downloaded film</summary>
      {open && url && <video controls playsInline preload="metadata" src={url} aria-label="Exported film" />}
    </details>
  );
}

export function ExportDialog({
  config,
  project,
  update,
  time,
  onClose,
  audio,
  imageLoading,
  missingImage = false,
  onReplaceImage,
  actionCue,
  initialCue = false,
  onEditCut,
  onSaveEdit,
}: {
  audio: AudioController;
  imageLoading: boolean;
  missingImage?: boolean;
  onReplaceImage?: () => void;
  actionCue?: ActionCue;
  initialCue?: boolean;
  config: FrameConfig;
  project: Project;
  update: (p: Partial<Project>) => void;
  time: number;
  onClose: () => void;
  onEditCut?: () => void;
  onSaveEdit?: () => void;
}) {
  const cut = getFilmRange(project.scenes[project.id]?.filmRange, project.duration, project.fps);
  const [filmFrom, setFilmFrom] = useState<"cut" | "whole">(cut.isWhole ? "whole" : "cut");
  const [kind, setKind] = useState<Format>(initialCue ? "proof" : "mp4");
  const [proofFrom, setProofFrom] = useState<"playhead" | "cue">(initialCue ? "cue" : "playhead");
  const [progress, setProgress] = useState<number | null>(null);
  const [notice, setNotice] = useState<{
    text: string;
    error?: boolean;
  } | null>(null);
  const [file, setFile] = useState<{ blob: Blob; name: string } | null>(null);
  const [inspect, setInspect] = useState(false);
  const [inspectionFrame, setInspectionFrame] = useState<number | null>(null);
  const [stillAt, setStillAt] = useState<number | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [durationDraft, setDurationDraft] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const frameSlider = useRef<HTMLInputElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const relink = useRef<HTMLInputElement>(null);
  const [width, height] = getFrameSize(project.aspect);
  const still = kind === "png";
  const proof = kind === "proof";
  const selected = kind === "mp4" && filmFrom === "cut" && !cut.isWhole;
  const cueRange = proof && proofFrom === "cue" ? actionCue : undefined;
  const length = selected ? cut.duration : cueRange ? cueRange.end - cueRange.start : proof ? Math.min(3, config.duration) : config.duration;
  const sourceTime = (position: number) => config.inkScore?.enabled && config.inkScore.cues.length
    ? playbackFrameAt(position, config.duration, config.fps) / config.fps : position;
  const playhead = sourceTime(Math.min(config.duration, Math.max(0, time)));
  const start = selected ? cut.start : sourceTime(cueRange?.start ?? (proof ? Math.min(playhead, config.duration - length) : 0));
  const frameCount = Math.max(1, Math.round(length * config.fps));
  const previewStart = proof || selected ? start : playhead;
  const index = Math.max(0, Math.min(frameCount - 1, inspectionFrame ?? Math.round((previewStart - start) * config.fps)));
  const frameTime = still ? stillAt ?? playhead
    : inspect ? exportFrameTime({ startTime: start, fps: config.fps }, index) : previewStart;
  const scoreStart = still ? frameTime : start;
  const scoreFrames = still ? 1 : frameCount;
  const scoreCues = useMemo(() => getExportInkCues(config, scoreStart, scoreFrames), [config, scoreStart, scoreFrames]);
  const included = scoreCues.filter(cue => cue.inFrame);
  const cropped = scoreCues.filter(cue => !cue.inFrame);
  const scoreScope = still ? "this frame" : selected ? "this passage" : proof ? "this clip" : "this film";
  const busy = progress !== null;
  const pendingAudio =
    !still &&
    audio.settings.includeSound &&
    Boolean(audio.busy || (audio.selectedName && !audio.wav));
  const durationValid =
    durationDraft === null ||
    (durationDraft.trim() !== "" &&
      Number.isFinite(Number(durationDraft)) &&
      Number(durationDraft) >= 1 &&
      Number(durationDraft) <= 120);
  const withSound = audio.settings.includeSound && Boolean(audio.selectedName || audio.wav);
  const { check, retry } = useOutputCheck(still, project.aspect, config.fps, length, withSound);
  const blocked = !still && !check?.supported;
  const finalizing = !still && progress !== null && progress >= 0.96;
  const progressLabel = still
    ? "Preparing still"
    : finalizing
      ? "Finishing video"
      : progress === 0
        ? "Preparing video"
        : "Rendering frames";
  const filmFailure = !still && notice?.error ? notice.text : "";
  const alternative = !still && check && !check.supported
    ? check.reason || "This device cannot encode this MP4."
    : filmFailure;
  const statusText = previewError || (!filmFailure && notice?.text);

  useEffect(() => {
    if (!preview.current || imageLoading || missingImage) return;
    try {
      composeFrame(preview.current, config, frameTime);
      setPreviewError("");
    } catch (error) {
      setPreviewError(
        error instanceof Error
          ? error.message
          : "The composition could not be previewed.",
      );
    }
  }, [config, frameTime, imageLoading, missingImage, inspect]);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (busy) cancel.current?.focus({ preventScroll: true });
  }, [busy]);

  function clearResult() {
    setNotice(null);
    setFile(null);
    setInspectionFrame(null);
  }

  async function run() {
    if (file) {
      download(file.blob, file.name);
      return;
    }
    if (
      abort.current ||
      blocked ||
      (kind === "mp4" && !durationValid) ||
      pendingAudio ||
      imageLoading ||
      missingImage ||
      previewError
    )
      return;
    const ctl = new AbortController();
    abort.current = ctl;
    setProgress(0);
    setNotice(null);
    try {
      const settings = {
        ...config,
        projectDuration: config.duration,
        startTime: start,
        duration: length,
      };
      const blob = still
        ? await exportPNG(config, frameTime)
        : await exportMP4(settings, setProgress, ctl.signal);
      ctl.signal.throwIfAborted();
      const name = fileName(project.name, kind, selected);
      download(blob, name);
      setFile({ blob, name });
      setNotice({ text: "Download started." });
    } catch (error) {
      const cancelled = ctl.signal.aborted;
      setNotice({
        text: cancelled
          ? "Export cancelled. Your settings are ready to use again."
          : error instanceof Error
            ? error.message
            : "Export failed. Try again.",
        error: !cancelled,
      });
    } finally {
      abort.current = null;
      setProgress(null);
      requestAnimationFrame(() =>
        action.current?.focus({ preventScroll: true }),
      );
    }
  }

  return (
    <Dialog
      title="Export composition"
      onClose={() => {
        if (!abort.current) onClose();
      }}
    >
      <div className="export-sheet">
        <div className={"print-proof" + (inspect ? " is-inspecting" : "")}>
          <div className="proof-window" id="export-proof-image">
            <canvas
              ref={preview}
              width={inspect ? width : width / 4}
              height={inspect ? height : height / 4}
              hidden={Boolean(previewError) || imageLoading || missingImage}
              aria-label={"Composition preview at " + timeLabel(frameTime)}
            />
          </div>
          <div className="proof-caption">
            <strong>{project.name}</strong>
            <span>
              {width} × {height} px
            </span>
            <small>
              {still && stillAt !== null ? "Selected frame at " : inspect && !still ? "Scene time "
                : selected ? "Selection starts at " : proof ? "Clip starts at " : "Playhead "}
              {timeLabel(frameTime)}
            </small>
            <button type="button" className="export-link proof-inspect" aria-expanded={inspect}
              aria-controls="export-proof-image export-proof-controls" disabled={busy || imageLoading || missingImage}
              onClick={() => setInspect(value => !value)}>
              {inspect ? "Close preview" : still ? "Inspect still" : "Inspect frames"}
            </button>
          </div>
          <div id="export-proof-controls" className="proof-inspect-controls" hidden={!inspect || still}>
            <div className="proof-frame-readout">
              <label htmlFor="export-proof-frame">Preview frame</label>
              <span>{index + 1} of {frameCount}</span>
            </div>
            <input ref={frameSlider} id="export-proof-frame" type="range" min={0} max={frameCount - 1} step={1} value={index}
              disabled={busy || frameCount === 1} aria-valuetext={`Frame ${index + 1} of ${frameCount}, scene time ${timeLabel(frameTime)}`}
              onChange={event => setInspectionFrame(Number(event.currentTarget.value))} />
            <div className="proof-ends">
              <button type="button" className="export-link" disabled={busy || index === 0}
                onClick={() => setInspectionFrame(0)}>First frame</button>
              <button type="button" className="export-link" disabled={busy || index === frameCount - 1}
                onClick={() => setInspectionFrame(frameCount - 1)}>Last frame</button>
            </div>
            <button type="button" className="export-link proof-still" disabled={busy || imageLoading || missingImage || Boolean(previewError)}
              onClick={() => { clearResult(); setStillAt(frameTime); setKind("png"); }}>
              Use this frame for PNG
            </button>
          </div>
          {Boolean(config.inkScore?.cues.length) && (
            <section className="proof-score" aria-label="Ink Score in this export">
              <div className="proof-score-heading">
                <strong>Ink Score</strong>
                <span>{!config.inkScore?.enabled ? "Off for this export" : !included.length ? "No cues in " + scoreScope
                  : still ? included.map(cue => "Cue " + cue.number).join(" + ") + " in this frame"
                  : included.length + (included.length === 1 ? " cue in " : " cues in ") + scoreScope}</span>
              </div>
              {!still && included.length > 0 && <div className="proof-cues">
                {included.map(cue =>
                  <button type="button" key={cue.id} className="proof-cue"
                    aria-controls="export-proof-image export-proof-controls"
                    aria-current={inspect && index === cue.frame ? "location" : undefined}
                    aria-label={`Inspect cue ${cue.number}${cue.underway ? ", already in progress at the start" : ""}`}
                    disabled={busy || imageLoading || missingImage || Boolean(previewError)}
                    onClick={() => {
                      setInspectionFrame(cue.frame);
                      setInspect(true);
                      requestAnimationFrame(() => frameSlider.current?.focus());
                    }}>
                    <span>Cue {cue.number}</span>
                    <small>{cue.underway ? "In progress at start" : "Inspect frame"}</small>
                  </button>
                )}
              </div>}
              {cropped.length > 0 && <small className="proof-score-note">
                {cropped.map(cue => "Cue " + cue.number).join(", ")} {cropped.length === 1 ? "falls" : "fall"} outside the artwork frame.
              </small>}
            </section>
          )}
        </div>
        <div className="export-options">
        <fieldset
          disabled={busy}
          className="export-form"
          onChange={clearResult}
          aria-label="Export settings"
        >
          <fieldset className="format-choices">
            <legend>Format</legend>
            <div>
              {formats.map(({ id, label, icon }) => (
                <label className="format-choice" key={id}>
                  <input
                    type="radio"
                    name="export-format"
                    value={id}
                    checked={id === kind}
                    onChange={() => {
                      setDurationDraft(null);
                      setStillAt(null);
                      setKind(id);
                    }}
                  />
                  <Icon name={icon} size={16} />
                  <span>{id === "mp4" && !cut.isWhole ? "MP4 film" : label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {kind === "mp4" && (
            <div className="film-extent">
              <label>
                Film range
                {cut.isWhole ? <span className="whole-scene">Whole scene</span> : (
                  <select value={filmFrom} onChange={e => {
                    setDurationDraft(null);
                    setFilmFrom(e.currentTarget.value as typeof filmFrom);
                  }}>
                    <option value="cut">Selected passage</option>
                    <option value="whole">Whole scene</option>
                  </select>
                )}
              </label>
              {onEditCut && <button type="button" className="export-link" onClick={onEditCut}>
                {cut.isWhole ? "Choose a passage" : "Edit selection"}
              </button>}
              {selected && <p className="export-cut-summary">
                {timeLabel(cut.start)} – {timeLabel(cut.end)} <span>·</span> {frameCount} {frameCount === 1 ? "frame" : "frames"}
              </p>}
            </div>
          )}
          <div
            className={
              "output-fields" +
              (still ? " still-fields" : proof ? " clip-fields" : "")
            }
          >
            <label>
              Canvas
              <select
                aria-label="Canvas"
                value={project.aspect}
                onChange={(e) =>
                  update({ aspect: e.target.value as Project["aspect"] })
                }
              >
                {Object.keys(ratioLabel).map((a) => (
                  <option value={a} key={a}>
                    {a[0].toUpperCase() + a.slice(1)} ·{" "}
                    {ratioLabel[a as Project["aspect"]]}
                  </option>
                ))}
              </select>
            </label>
            {!still && (
              <label>
                Frame rate
                <select
                  aria-label="Frame rate"
                  value={project.fps}
                  onChange={(e) =>
                    update({ fps: Number(e.target.value) as 30 | 60 })
                  }
                >
                  <option value={30}>30 fps</option>
                  <option value={60}>60 fps</option>
                </select>
              </label>
            )}
            {kind === "mp4" && (
              selected ? (
                <div className="cut-duration">
                  <span>Cut length</span>
                  <output>{Number(length.toFixed(3))} s</output>
                </div>
              ) : <label>
                Scene length
                <span className="export-duration">
                  <input
                    type="number"
                    min={1}
                    max={120}
                    step="any"
                    aria-label="Duration in seconds"
                    value={durationDraft ?? project.duration}
                    aria-invalid={!durationValid}
                    aria-describedby={
                      durationValid ? undefined : "export-duration-error"
                    }
                    onChange={(e) => setDurationDraft(e.currentTarget.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && durationValid) {
                        e.preventDefault();
                        e.currentTarget.blur();
                      }
                    }}
                    onBlur={(e) => {
                      if (!durationValid) return;
                      const value = e.currentTarget.valueAsNumber;
                      if (value !== project.duration)
                        update({ duration: value });
                      setDurationDraft(null);
                    }}
                  />
                  <span aria-hidden="true">s</span>
                </span>
              </label>
            )}
          </div>
          {kind === "mp4" && !durationValid && (
            <p
              id="export-duration-error"
              role="status"
              className="export-error"
            >
              Enter a duration between 1 and 120 seconds.
            </p>
          )}
          {still && stillAt !== null && (
            <div className="still-source">
              <span>Still frame · {timeLabel(stillAt)}</span>
              <button type="button" className="export-link" onClick={() => { clearResult(); setStillAt(null); }}>Use playhead</button>
            </div>
          )}
          {proof && (
            <>
              {actionCue && (
                <label className="proof-source">
                  Proof range
                  <select value={proofFrom} onChange={e => setProofFrom(e.currentTarget.value as typeof proofFrom)}>
                    <option value="playhead">From playhead</option>
                    <option value="cue">{actionCue.title}</option>
                  </select>
                </label>
              )}
              <p className="proof-range">
                A {Number(length.toFixed(2))}-second MP4, from <b>{timeLabel(start)}</b> to{" "}
                <b>{timeLabel(start + length)}</b>.
                {cueRange?.status === "lead-in" && " This film ends before the action. The proof shows the available lead-in."}
                {cueRange?.status === "drawing" && " The action occurs during the drawing sequence."}
              </p>
            </>
          )}
          <div className="export-includes">
            <label className="check">
              <input
                type="checkbox"
                checked={project.includeCode}
                onChange={(e) => update({ includeCode: e.target.checked })}
              />
              Include drawing code
            </label>
            {!still && (audio.selectedName || audio.busy) && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={audio.settings.includeSound}
                  onChange={(e) =>
                    audio.setSettings({ includeSound: e.target.checked })
                  }
                />
                <span>
                  Include soundtrack
                  {audio.selectedName && <small>{audio.selectedName}</small>}
                </span>
              </label>
            )}
          </div>
        </fieldset>
        <p className="output-recipe" role="status">
          {still ? "Lossless PNG" : !check ? "Checking film export on this device…" : check.mode === "local"
            ? "Local encoder · H.264 High · CRF 18 · Rec.709" : "On-device MP4 · HD · Up to 20 s at 30 fps"}
          {!still &&
            audio.settings.includeSound &&
            audio.wav &&
            " · AAC stereo, 48 kHz"}
        </p>
        {alternative && (
          <div className="export-alternative">
            <p role={filmFailure ? "alert" : "status"}>{alternative}</p>
            <div>
              {check?.mode === "browser" && !check.supported && project.fps === 30 && frameCount <= 600 &&
                window.isSecureContext && typeof VideoEncoder !== "undefined" &&
                <button type="button" className="export-link" onClick={retry}>Check again</button>}
              {check?.mode === "browser" && project.fps !== 30 && (
                <button type="button" className="export-link" onClick={() => { clearResult(); update({ fps: 30 }); }}>Use 30 fps</button>
              )}
              {length > 20 && onEditCut && (
                <button type="button" className="export-link" onClick={onEditCut}>Choose a shorter passage</button>
              )}
              <button type="button" className="export-link" onClick={() => { clearResult(); setKind("png"); }}>Choose PNG still</button>
              {onSaveEdit && <button type="button" className="export-link" onClick={onSaveEdit}>Save this edit</button>}
            </div>
            {onSaveEdit && <small>To finish in the local studio, save a variation and export its backup from Presets → Saved.
              {withSound && " Keep the original audio file to relink it."}</small>}
          </div>
        )}
        {pendingAudio && (
          <div className="export-notice">
            <span role="status">
            {audio.busy
              ? "Preparing the soundtrack…"
              : (audio.error || "Choose the original audio file, or turn off Include soundtrack to export a silent film.")}
            </span>
            {!audio.busy && <div>
              <input hidden ref={relink} type="file" accept="audio/*,.mp3,.flac,.wav" onChange={e => {
                const file = e.currentTarget.files?.[0];
                e.currentTarget.value = "";
                if (file) void audio.importFiles([file], false, true);
              }} />
              <button type="button" className="export-link" onClick={() => relink.current?.click()}>Relink soundtrack</button>
            </div>}
          </div>
        )}
        {missingImage && (
          <div className="export-alternative">
            <p role="status">This edit needs its source image before it can be exported.</p>
            {onReplaceImage && <button type="button" className="export-link" onClick={onReplaceImage}>Choose the original image</button>}
          </div>
        )}
        {imageLoading && !missingImage && (
          <p role="status" className="export-notice">
            Loading the source image…
          </p>
        )}
        {busy && (
          <div className="print-progress">
            <div>
              <span role="status">{progressLabel}</span>
              <span aria-hidden="true">{Math.round(progress * 100)}%</span>
            </div>
            <progress
              value={progress}
              max={1}
              aria-label={progressLabel}
              aria-valuetext={
                finalizing
                  ? "Encoding the completed frames"
                  : still || !progress
                    ? progressLabel
                    : "Frame " +
                      Math.min(
                        frameCount,
                        Math.round((progress / 0.96) * frameCount),
                      ) +
                      " of " +
                      frameCount
              }
            />
          </div>
        )}
        {statusText && (
          <p
            role={previewError || notice?.error ? "alert" : "status"}
            className={
              "export-notice" +
              (previewError || notice?.error ? " export-error" : "")
            }
          >
            {file && <Icon name="save" size={15} />}
            {statusText}
          </p>
        )}
        {file && !still && <FilmReview file={file.blob} />}
        <div className="dialog-footer">
          {busy ? (
            <button
              className="outline"
              ref={cancel}
              onClick={() => abort.current?.abort()}
            >
              Cancel export
            </button>
          ) : (
            <button className="outline" onClick={onClose}>
              Close
            </button>
          )}
          <button
            className="primary"
            ref={action}
            disabled={
              busy ||
              blocked ||
              pendingAudio ||
              imageLoading ||
              missingImage ||
              Boolean(previewError) ||
              (kind === "mp4" && !durationValid)
            }
            onClick={() => void run()}
          >
            <Icon name="export" size={16} />
            {busy
              ? finalizing
                ? "Finishing…"
                : "Rendering…"
              : file
                ? "Download again"
                : still
                  ? "Download PNG"
                  : proof
                    ? "Render proof"
                    : "Export video"}
          </button>
        </div>
        </div>
      </div>
    </Dialog>
  );
}
