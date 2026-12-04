import { useEffect, useRef } from "react";
import { getFilmRange, type SavedFilmRange } from "./filmRange";
import type { ActionCue } from "./actionCues";
import type { AudioController } from "./WorkspaceParts";
import { Icon } from "./Icons";
import { timeLabel } from "./project";

type Boundary = "start" | "end";
const seconds = (time: number) => Number(time.toFixed(3)) + " s";

export function FilmCutEditor({
  saved, fps, duration, audio, cue, open, onOpen, onSave, onDragStart, onExport,
}: {
  saved?: SavedFilmRange;
  fps: 30 | 60;
  duration: number;
  audio: AudioController;
  cue?: ActionCue;
  open: boolean;
  onOpen: (value: boolean) => void;
  onSave: (value?: SavedFilmRange) => void;
  onDragStart: () => void;
  onExport: () => void;
}) {
  const range = getFilmRange(saved, duration, fps);
  const playedRange = useRef("");
  const rangeKey = [range.start, range.end].join("/");
  useEffect(() => {
    if (audio.loopingRange && playedRange.current && playedRange.current !== rangeKey)
      audio.pause();
  }, [audio.loopingRange, audio.pause, rangeKey]);

  function commit(startFrame: number, endFrame: number) {
    const next = getFilmRange({ startFrame, endFrame, fps }, duration, fps);
    if (next.startFrame !== range.startFrame || next.endFrame !== range.endFrame)
      onSave(next.isWhole ? undefined : { startFrame: next.startFrame, endFrame: next.endFrame, fps });
  }
  function mark(boundary: Boundary, frame: number, inspect = true) {
    audio.pause();
    if (boundary === "start") {
      const start = Math.min(range.endFrame - 1, Math.max(0, frame));
      commit(start, range.endFrame);
      if (inspect) audio.seek(start / fps);
    } else {
      const end = Math.min(range.totalFrames, Math.max(range.startFrame + 1, frame));
      commit(range.startFrame, end);
      if (inspect) audio.seek((end - 1) / fps);
    }
  }
  function useGesture() {
    if (!cue) return;
    audio.pause();
    const start = Math.min(range.totalFrames - 1, Math.round(cue.start * fps));
    const end = Math.min(range.totalFrames, Math.max(start + 1, Math.round(cue.end * fps)));
    commit(start, end);
    audio.seek(start / fps);
  }
  function loop() {
    if (audio.loopingRange) audio.pause();
    else {
      playedRange.current = rangeKey;
      audio.loopRange(range.start, range.end);
    }
  }
  function nudgeButtons(boundary: Boundary) {
    const isStart = boundary === "start";
    const frame = isStart ? range.startFrame : range.endFrame;
    return (
      <div className="cut-boundary" key={boundary}>
        <div className="cut-stamp">
          <strong>{isStart ? "Start" : "End"}</strong>
          <output aria-label={isStart ? "Cut start time" : "Cut end time"}>{timeLabel(frame / fps)}</output>
        </div>
        <div className="cut-adjust">
          <button type="button" aria-label={`Move cut ${boundary} one frame earlier`}
            disabled={frame <= (isStart ? 0 : range.startFrame + 1)}
            onClick={() => mark(boundary, frame - 1)}>−</button>
          <button type="button" aria-label={`Move cut ${boundary} one frame later`}
            disabled={frame >= (isStart ? range.endFrame - 1 : range.totalFrames)}
            onClick={() => mark(boundary, frame + 1)}>+</button>
          <button type="button" className="cut-mark" aria-label={`Set cut ${boundary} at playhead`}
            onClick={() => mark(boundary, Math.round(audio.currentTime() * fps), false)}>Set at playhead</button>
        </div>
      </div>
    );
  }
  return (
    <section className="cut-editor" aria-label="Film cut">
      <button type="button" className="cut-disclosure" id="edit-film-cut"
        aria-label="Edit cut" aria-describedby="film-cut-summary" aria-expanded={open}
        aria-controls="film-cut-controls" onClick={() => onOpen(!open)}>
        <span><Icon name="film" size={15} /> Edit cut</span>
        <span className="cut-summary" id="film-cut-summary">{range.isWhole ? "Whole scene" : `${timeLabel(range.start)} – ${timeLabel(range.end)}`}
          <span className="cut-length"> · {seconds(range.duration)}</span>
        </span>
        <Icon name="chevron" size={15} />
      </button>
      <div id="film-cut-controls" className="cut-controls" hidden={!open}>
        <div className="cut-rail" onPointerDownCapture={onDragStart}>
          <div className="cut-rail-line" aria-hidden="true"><i style={{
            left: (100 * range.startFrame / range.totalFrames) + "%",
            right: (100 * (1 - range.endFrame / range.totalFrames)) + "%",
          }} /></div>
          {(["start", "end"] as const).map(boundary => {
            const frame = boundary === "start" ? range.startFrame : range.endFrame;
            return <input key={boundary} type="range" className={"cut-handle cut-" + boundary}
              aria-label={boundary === "start" ? "Cut start" : "Cut end"}
              aria-describedby={boundary === "end" ? "cut-end-guide" : undefined}
              min={0} max={range.totalFrames} step={1} value={frame}
              aria-valuemin={boundary === "start" ? 0 : range.startFrame + 1}
              aria-valuemax={boundary === "start" ? range.endFrame - 1 : range.totalFrames}
              aria-valuetext={timeLabel(frame / fps) + ", frame " + frame}
              onChange={event => mark(boundary, Number(event.currentTarget.value))} />;
          })}
        </div>
        <div className="cut-boundaries">{nudgeButtons("start")}{nudgeButtons("end")}</div>
        <p className="cut-guide" id="cut-end-guide">End marks the first frame outside the cut. Nudge it to see the last frame you’ll keep.</p>
        <div className="cut-actions">
          <button type="button" className="cut-loop" aria-pressed={audio.loopingRange} onClick={loop}>
            <Icon name={audio.loopingRange ? "pause" : "loop"} size={14} />{audio.loopingRange ? "Stop loop" : "Loop selection"}
          </button>
          {cue && cue.status !== "lead-in" && <button type="button" onClick={useGesture}
            title={cue.title} aria-label={"Use gesture: " + cue.title}>Use gesture</button>}
          {!range.isWhole && <button type="button" onClick={() => { audio.pause(); onSave(undefined); }}>Reset cut</button>}
          <button type="button" className="cut-export" onClick={onExport}>
            <Icon name="export" size={14} /> Export film
          </button>
        </div>
      </div>
    </section>
  );
}
