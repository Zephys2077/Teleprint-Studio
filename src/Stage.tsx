import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { getPreset, renderArt } from "./art";
import { drawingPass, drawingTime } from "./art/timing";
import { normalizeRevealStyle, printPasses } from "./art/reveal";
import { composeFrame, getFrameSize, type FrameConfig } from "./export";
import { Icon } from "./Icons";
import { ratioLabel } from "./project";
import { playbackFrameAt } from "./filmRange";
import { useLiveCanvas } from "./useLiveCanvas";
import type { AudioController } from "./WorkspaceParts";

export type StageView = "canvas" | "output";

export function Stage({
  config,
  audio,
  view,
  onView,
  onComposition,
  onSource,
  missing,
  suspended,
}: {
  config: FrameConfig;
  audio: AudioController;
  view: StageView;
  onView: (view: StageView) => void;
  onComposition: (includeCode: boolean) => void;
  onSource: () => void;
  missing: boolean;
  suspended: boolean;
}) {
  const shell = useRef<HTMLDivElement>(null);
  const expandButton = useRef<HTMLButtonElement>(null);
  const pass = useRef<HTMLSpanElement>(null);
  const [guides, setGuides] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [theater, setTheater] = useState(false);
  const [controlsHidden, setControlsHidden] = useState(false);
  const [scale, setScale] = useState<"fit" | "pixels">("fit");
  const last = useRef<{
    config: FrameConfig;
    time: number;
    view: StageView;
  } | null>(null);
  const [w, h] = getFrameSize(config.aspect);
  const isOutput = view === "output";
  const revealPasses = printPasses(normalizeRevealStyle(config.revealStyle), config.revealReverse);
  const imageCanvas = !isOutput && config.id === "image";
  const { canvas, error } = useLiveCanvas(
    (surface, _, resized) => {
      const position = audio.currentTime();
      const time = config.inkScore?.enabled && config.inkScore.cues.length
        ? playbackFrameAt(position, config.duration, config.fps) / config.fps : position;
      const label = audio.playing
        ? drawingPass(drawingTime(time, config.duration, config.processingSpeed), revealPasses).toUpperCase()
        : "PAUSED";
      if (pass.current && pass.current.textContent !== label)
        pass.current.textContent = label;
      if (
        !resized &&
        last.current?.config === config &&
        last.current.view === view &&
        last.current.time === time
      )
        return;
      if (isOutput) composeFrame(surface, config, time);
      else
        renderArt(surface, {
          ...config,
          time,
          values: config.valuesAt?.(time) ?? config.values,
          audio: config.audioAt?.(time),
        });
      last.current = { config, time, view };
    },
    { fps: config.fps, playing: audio.playing, suspended },
  );
  useEffect(() => {
    const change = () =>
      setExpanded(document.fullscreenElement === shell.current);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  useEffect(() => {
    if (theater) expandButton.current?.focus({ preventScroll: true });
  }, [theater]);
  useEffect(() => {
    if (!expanded && !theater) {
      setControlsHidden(false);
      return;
    }
    let timeout = 0;
    const show = () => {
      setControlsHidden(false);
      clearTimeout(timeout);
      timeout = window.setTimeout(() => setControlsHidden(true), 2200);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape" && theater) setTheater(false);
      if (event.key === "Tab" && theater && shell.current) {
        const controls = shell.current.querySelectorAll<HTMLButtonElement>(
          "button:not(:disabled)",
        );
        const first = controls[0],
          last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        }
        if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
      show();
    };
    show();
    window.addEventListener("pointermove", show, { passive: true });
    window.addEventListener("pointerdown", show, { passive: true });
    window.addEventListener("keydown", key);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener("pointermove", show);
      window.removeEventListener("pointerdown", show);
      window.removeEventListener("keydown", key);
    };
  }, [expanded, theater]);
  async function fullscreen() {
    if (theater) {
      setTheater(false);
      return;
    }
    try {
      if (expanded) await document.exitFullscreen();
      else if (document.fullscreenEnabled && shell.current)
        await shell.current.requestFullscreen();
      else setTheater(true);
    } catch {
      setTheater(true);
    }
  }
  async function inspect() {
    if (expanded) await document.exitFullscreen();
    setTheater(false);
    onSource();
  }
  const native = isOutput && scale === "pixels";
  const frameStyle = {
    "--frame-ratio": w / h,
    "--native-width": w / (window.devicePixelRatio || 1) + "px",
    "--native-height": h / (window.devicePixelRatio || 1) + "px",
  } as CSSProperties;
  return (
    <div
      id="artwork-monitor"
      role={theater ? "dialog" : "region"}
      aria-modal={theater || undefined}
      aria-label="Artwork monitor"
      tabIndex={-1}
      className={
        "stage live-stage" +
        (theater ? " theater" : "") +
        (controlsHidden ? " controls-hidden" : "")
      }
      ref={shell}
    >
      <div className="stage-head">
        <span className="monitor-title">
          <Icon name="screen" size={17} />
          Monitor
        </span>
        <span className="stage-status">
          <i className={audio.playing ? "live" : ""} />
          <span ref={pass}>{audio.playing ? "LIVE PREVIEW" : "PAUSED"}</span>
        </span>
        <div className="stage-view" role="group" aria-label="Preview framing">
          <button
            aria-pressed={!isOutput}
            title={
              config.id === "image"
                ? "Show the artwork in the selected canvas format"
                : "Fill the stage with the animated artwork"
            }
            onClick={() => onView("canvas")}
          >
            Canvas
          </button>
          <button
            aria-pressed={isOutput}
            title="Preview the exact export composition"
            onClick={() => onView("output")}
          >
            Output <span>{ratioLabel[config.aspect]}</span>
          </button>
        </div>
        <span className="stage-actions">
          {isOutput && (
            <button
              aria-label="Safe-area guides"
              aria-pressed={guides}
              onClick={() => setGuides(!guides)}
              title="Safe-area guides"
            >
              <Icon name="grid" size={14} />
            </button>
          )}
          <button
            ref={expandButton}
            aria-label={
              expanded || theater ? "Exit fullscreen" : "Expand preview"
            }
            title={expanded || theater ? "Exit fullscreen" : "Expand preview"}
            onClick={() => void fullscreen()}
          >
            <Icon name="expand" size={16} />
          </button>
        </span>
      </div>
      <div
        role={native ? "region" : undefined}
        tabIndex={native ? 0 : undefined}
        aria-label={native ? "Full-size artwork. Use the arrow keys to pan." : undefined}
        className={
          "screen-well " +
          (isOutput
            ? "output-well"
            : imageCanvas
              ? "image-well"
              : "canvas-well") +
          (native ? " native" : "")
        }
        style={frameStyle}
      >
        <div className="screen-frame">
          <canvas ref={canvas} role="img" aria-label={"Animated ASCII preview of " + (config.projectTitle?.trim() || getPreset(config.id, config.motionVersion).name)} />
          {guides && isOutput && <span className="safe-guide" />}
        </div>
        {error && (
          <span role="alert" className="stage-error">
            {error}
          </span>
        )}
      </div>
      <div className="stage-foot">
        <button
          className="replay-drawing"
          title="Play the drawing from the first mark"
          onClick={() => {
            audio.seek(0);
            void audio.play();
          }}
        >
          <Icon name="reset" size={14} />
          <span>Replay drawing</span>
        </button>
        {isOutput && (
          <button
            className="pixel-scale"
            title="Toggle fit or actual pixels"
            onClick={() => setScale(native ? "fit" : "pixels")}
          >
            {native ? "100%" : "Fit"}
          </button>
        )}
        {isOutput ? (
          <div
            className="stage-composition"
            role="group"
            aria-label="Export composition"
          >
            <button
              aria-pressed={!config.includeCode}
              title="Preview artwork without the code panel"
              onClick={() => onComposition(false)}
            >
              Art only
            </button>
            <button
              aria-pressed={config.includeCode}
              disabled={missing}
              title="Preview artwork with its drawing code"
              onClick={() => onComposition(true)}
            >
              Art + code
            </button>
          </div>
        ) : (
          <button
            className="show-code-frame"
            disabled={missing}
            onClick={() => onComposition(true)}
          >
            {config.includeCode ? "View art + code" : "Add drawing code"}
          </button>
        )}
        <button
          aria-label="Inspect source"
          title="Inspect source"
          onClick={() => void inspect()}
        >
          <Icon name="code" size={17} />
        </button>
      </div>
    </div>
  );
}
