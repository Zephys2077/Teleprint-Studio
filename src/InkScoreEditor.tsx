import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { getPreset, inspectInkPoint, projectInkCue, renderArt, renderInkReference } from "./art";
import { artworkBounds, normalizeArtworkFrame } from "./art/artworkFrame";
import {
  defaultInkHold, defaultInkRadius, inkInspectionFrame, inkRelease, maxInkCues, normalizeInkScore, type InkCue, type InkScore,
} from "./art/inkScore";
import type { ArtOptions } from "./art/model";
import { getFrameSize, type FrameConfig } from "./export";
import { playbackFrameAt } from "./filmRange";
import { Icon } from "./Icons";
import { timeLabel } from "./project";
import { useLiveCanvas } from "./useLiveCanvas";
import { Dialog, Range, type AudioController } from "./WorkspaceParts";
import "./inkScore.css";

type Point = {x: number; y: number};
type Placement = "add" | "move" | "record" | null;
type Candidate = {cue: InkCue; nearest: Point | null};

const centre = {x: 0.5, y: 0.5};
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const byTime = (a: InkCue, b: InkCue) => a.time - b.time;

export function InkScoreEditor({config, audio, onApply, onClose}: {
  config: FrameConfig;
  audio: AudioController;
  onApply: (score: InkScore) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(() => normalizeInkScore(config.inkScore));
  const [selectedId, setSelectedId] = useState<string | undefined>(draft.cues[0]?.id);
  const [placement, setPlacement] = useState<Placement>(draft.cues.length ? null : "add");
  const [original, setOriginal] = useState(false);
  const [aim, setAim] = useState<Point | null>(null);
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [notice, setNotice] = useState("");
  const picker = useRef<HTMLButtonElement>(null);
  const monitor = useRef<HTMLElement>(null);
  const tapFrame = useRef<number | null>(null);
  const previousDraw = useRef<{config: FrameConfig; score?: InkScore; reference: boolean; frame: number} | null>(null);
  const wasPlaying = useRef(false);
  const selected = draft.cues.find(cue => cue.id === selectedId);
  const count = draft.cues.length;
  const history = useRef<InkScore[]>([]);
  const dragging = useRef<"armed" | "editing" | null>(null);
  const lastFrame = Math.max(0, Math.round(config.duration * config.fps) - 1);
  const asFrame = (time: number) => clamp(Math.round(time * config.fps), 0, lastFrame);
  const currentFrame = () => playbackFrameAt(audio.currentTime(), config.duration, config.fps);
  const impressionFrame = (cue: InkCue) => inkInspectionFrame(cue, 0, config.fps, lastFrame + 1);
  const [frame, setFrame] = useState(() => playbackFrameAt(audio.currentTime(), config.duration, config.fps));
  const [outputW, outputH] = getFrameSize(config.aspect);
  const panelH = config.includeCode ? Math.round(outputH * clamp(config.split ?? 1 / 3, .25, .45)) : 0;
  const opening = artworkBounds(outputW, outputH - panelH, normalizeArtworkFrame(config.artworkFrame));
  const aspect = opening.width / opening.height;
  const sceneTitle = config.projectTitle?.trim() || getPreset(config.id, config.motionVersion).name;
  const reference = placement !== null;
  const canCompare = draft.enabled && count > 0;
  const effectiveScore = original || !canCompare ? undefined : draft;

  function options(time: number): ArtOptions {
    return {...config, artworkFrame: "bleed", time, duration: config.duration, inkScore: effectiveScore,
      audio: config.audioAt?.(time), values: config.valuesAt?.(time) ?? config.values};
  }
  function edit(next: InkScore) {
    if (dragging.current !== "editing") history.current = [...history.current.slice(-39), draft];
    if (dragging.current === "armed") dragging.current = "editing";
    setDraft(next);
  }
  function undo() {
    const old = history.current.pop();
    if (!old) return;
    audio.pause();
    setDraft(old);
    setSelectedId(old.cues.some(cue => cue.id === selectedId) ? selectedId : old.cues[0]?.id);
    setPlacement(old.cues.length ? null : "add");
    setOriginal(false);
    setAim(null);
    setCandidate(null);
    setNotice("Last edit undone.");
  }
  useEffect(() => {
    const end = () => { dragging.current = null; };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    window.addEventListener("blur", end);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      window.removeEventListener("blur", end);
    };
  }, []);
  const {canvas, error} = useLiveCanvas((surface, _, resized) => {
    const sourceFrame = playbackFrameAt(audio.currentTime(), config.duration, config.fps);
    const last = previousDraw.current;
    if (!resized && last?.config === config && last.frame === sourceFrame && last.reference === reference &&
        last.score === effectiveScore) return;
    const opts = options(sourceFrame / config.fps);
    if (reference) renderInkReference(surface, opts);
    else renderArt(surface, opts);
    previousDraw.current = {config, score: effectiveScore, reference, frame: sourceFrame};
  }, { fps: config.fps, playing: audio.playing });

  useEffect(() => {
    if (wasPlaying.current && !audio.playing && placement === "record") {
      setPlacement(null);
      setNotice("Recording stopped.");
    }
    wasPlaying.current = audio.playing;
  }, [audio.playing, placement]);
  useEffect(() => {
    if (!audio.playing) {
      setFrame(playbackFrameAt(audio.currentTime(), config.duration, config.fps));
      return;
    }
    const timer = window.setInterval(() => {
      setFrame(playbackFrameAt(audio.currentTime(), config.duration, config.fps));
    }, 75);
    return () => window.clearInterval(timer);
  }, [audio.playing, audio.currentTime, config.duration, config.fps]);

  function seek(next: number) {
    audio.pause();
    const target = clamp(next, 0, lastFrame);
    audio.seek(target / config.fps);
    setFrame(target);
    setCandidate(null);
    setNotice("");
    if (placement === "record") setPlacement(count < maxInkCues ? "add" : null);
  }
  function select(cue: InkCue) {
    seek(impressionFrame(cue));
    setSelectedId(cue.id);
    setPlacement(null);
    setAim(null);
    setOriginal(false);
  }
  function prepare(mode: "add" | "move") {
    if (mode === "move" && selected) seek(asFrame(selected.time));
    else audio.pause();
    setCandidate(null);
    setNotice("");
    setOriginal(false);
    setPlacement(mode);
    const point = mode === "move" && selected
      ? projectInkCue(selected, opening.width, opening.height, options(selected.time)) : null;
    setAim(point);
    picker.current?.focus();
    showMonitor();
  }
  function showMonitor() {
    if (matchMedia("(max-width: 650px)").matches)
      monitor.current?.scrollIntoView({block: "nearest", behavior: "instant"});
  }
  function preview(showOriginal: boolean) {
    if (placement === "record") audio.pause();
    setOriginal(showOriginal);
    setPlacement(null);
    setAim(null);
    setCandidate(null);
    setNotice("");
  }
  function togglePlay() {
    const wasPlaying = audio.playing;
    preview(original);
    if (wasPlaying) audio.pause();
    else {
      if (asFrame(audio.currentTime()) >= lastFrame) audio.seek(0);
      void audio.play(config.duration);
    }
  }
  function compare(showOriginal: boolean) {
    seek(currentFrame());
    preview(showOriginal);
  }
  function record() {
    if (placement === "record") {
      audio.pause();
      preview(false);
      return;
    }
    if (asFrame(audio.currentTime()) >= lastFrame) audio.seek(0);
    setOriginal(false);
    setPlacement("record");
    setCandidate(null);
    setAim(null);
    setNotice("");
    picker.current?.focus({preventScroll:true});
    showMonitor();
    void audio.play(config.duration);
  }
  function commitCue(cue: InkCue, keepRecording = placement === "record" && audio.playing) {
    const cues = placement === "move"
      ? draft.cues.map(item => item.id === cue.id ? cue : item)
      : [...draft.cues, cue];
    cues.sort(byTime);
    if (cues.length > maxInkCues) return;
    edit({enabled: count === 0 || draft.enabled, cues});
    setSelectedId(cue.id);
    setCandidate(null);
    setAim(null);
    setOriginal(false);
    if (!keepRecording || cues.length >= maxInkCues) {
      audio.pause();
      const firstImpression = impressionFrame(cue);
      audio.seek(firstImpression / config.fps);
      setFrame(firstImpression);
      setPlacement(null);
    }
    setNotice((placement === "move" ? "Cue moved to " : "Cue placed at ") + timeLabel(cue.time) + ".");
  }
  function place(point: Point, at = currentFrame()) {
    if (!placement || (placement !== "move" && count === maxInkCues)) return;
    if (at === lastFrame) {
      seek(at);
      setNotice("This is the final frame. Step back to give the ink time to appear.");
      return;
    }
    const time = at / config.fps;
    const moving = placement === "move" && selected;
    const cue: InkCue = {...point, time, aspect,
      id: moving ? selected.id : crypto.randomUUID?.() ?? "cue-" + Date.now().toString(36) + Math.random().toString(36).slice(2),
      hold: moving ? selected.hold : defaultInkHold,
      radius: moving ? clamp(projectInkCue(selected, opening.width, opening.height, options(time)).radius, .04, .5) : defaultInkRadius};
    const result = inspectInkPoint(opening.width, opening.height, options(time), cue);
    if (result.count) {
      commitCue(cue);
      return;
    }
    audio.pause();
    audio.seek(time);
    setFrame(at);
    if (placement === "record") setPlacement("add");
    setAim(point);
    setCandidate({cue, nearest: result.nearest});
    setNotice(result.nearest
      ? "No ink in this area. You can use the nearest mark or keep this position."
      : "No visible ink at this moment. Choose another time or keep this position.");
  }
  function tap(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0) { place(aim ?? centre); return; }
    const rect = event.currentTarget.getBoundingClientRect();
    place({x: clamp((event.clientX - rect.left) / rect.width, 0, 1), y: clamp((event.clientY - rect.top) / rect.height, 0, 1)},
      tapFrame.current ?? currentFrame());
    tapFrame.current = null;
  }
  function keys(event: KeyboardEvent<HTMLButtonElement>) {
    if (!placement) return;
    const step = event.shiftKey ? .1 : .01;
    const offsets: Record<string, [number, number]> = {ArrowLeft:[-step,0], ArrowRight:[step,0], ArrowUp:[0,-step], ArrowDown:[0,step]};
    const offset = offsets[event.key];
    if (!offset && event.key !== "Home") return;
    event.preventDefault();
    setCandidate(null);
    setNotice("");
    setAim(point => offset
      ? {x: clamp((point ?? centre).x + offset[0], 0, 1), y: clamp((point ?? centre).y + offset[1], 0, 1)} : centre);
  }
  function changeCue(key: "time" | "radius" | "hold", value: number) {
    if (!selected || selected[key] === value) return;
    edit({...draft, cues: draft.cues.map(cue => cue.id === selected.id ? {...cue, [key]: value} : cue).sort(byTime)});
  }
  function retime(cueFrame: number) {
    if (!selected) return;
    if (cueFrame === lastFrame) {
      setNotice("Choose a start before the final frame so the ink has time to appear.");
      return;
    }
    const time = cueFrame / config.fps;
    seek(impressionFrame({...selected, time}));
    setPlacement(null);
    setOriginal(false);
    changeCue("time", time);
  }
  function remove() {
    if (!selected) return;
    const cues = draft.cues.filter(cue => cue.id !== selected.id);
    edit({...draft, cues});
    setCandidate(null);
    setAim(null);
    if (cues.length) select(cues[0]);
    else {
      audio.pause();
      setPlacement("add");
      setSelectedId(undefined);
    }
    setNotice("Cue removed.");
  }

  const activeTarget = aim ?? centre;
  const previewLabel = reference ? placement === "record" ? "Recording taps" : "Placement view"
    : count && !draft.enabled ? "Score off" : original || !canCompare ? "Original preview" : "Scored preview";
  const selectedPoint = selected ? projectInkCue(selected, opening.width, opening.height, options(selected.time)) : null;
  const targetRadius = placement === "move" && selectedPoint ? clamp(selectedPoint.radius, .04, .5) : defaultInkRadius;
  const outsideTime = !!selected && selected.time >= lastFrame / config.fps;
  const outsideCrop = selectedPoint && (selectedPoint.x < 0 || selectedPoint.x > 1 || selectedPoint.y < 0 || selectedPoint.y > 1);
  function previewCue() {
    if (!selected || outsideTime) return;
    preview(false);
    showMonitor();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) seek(impressionFrame(selected));
    else audio.previewRange(Math.max(0, selected.time - .2), Math.min(config.duration, selected.time + selected.hold + inkRelease));
  }
  return <Dialog title="Ink Score" onClose={onClose} wide>
    <div className="ink-editor" onKeyDown={e => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z" &&
          !(e.target instanceof HTMLInputElement && e.target.type === "number")) {
        e.preventDefault();
        undo();
      }
    }}>
      <div className="ink-main">
        <section className="ink-monitor" ref={monitor} aria-label="Score preview">
          <div className="ink-monitor-head"><strong>{sceneTitle}</strong><span>{previewLabel}</span></div>
          <div className="ink-well" style={{"--ink-aspect": aspect} as CSSProperties}>
            <button type="button" ref={picker} className="ink-picture" data-picking={reference}
              aria-label="Place cue on artwork" aria-disabled={!reference} tabIndex={reference ? 0 : -1}
              aria-describedby={reference ? "ink-instructions ink-keyboard" : undefined} onClick={tap} onKeyDown={keys}
              onPointerDown={() => { tapFrame.current = placement === "record" ? currentFrame() : null; }}
              onPointerCancel={() => { tapFrame.current = null; }}>
              <canvas ref={canvas} role="img" aria-label={"ASCII artwork for " + sceneTitle}/>
              {reference && <span className="ink-target" data-origin={!aim} aria-hidden="true" style={{
                left: activeTarget.x * 100 + "%", top: activeTarget.y * 100 + "%",
                width: targetRadius * 200 * Math.min(1, 1 / aspect) + "%",
                height: targetRadius * 200 * Math.min(1, aspect) + "%"}}/>}
            </button>
          </div>
          {error && <p role="alert" className="ink-error">{error}</p>}
          {reference && <div className="ink-placement">
            <p id="ink-instructions">{placement === "record" ? "Tap each detail at the moment you want it to appear."
              : placement === "move" ? "Tap a new spot for this cue."
              : "All marks are visible here. Choose a moment, then tap the detail you want to reveal."}</p>
            <p id="ink-keyboard" className="ink-keyboard">Arrow keys aim. Enter places.</p>
            {aim && <span className="ink-position" aria-live="polite">{Math.round(aim.x * 100)}% across · {Math.round(aim.y * 100)}% down</span>}
          </div>}
          {reference && <div className="ink-suggestion">
            <p className="ink-notice" role="status">{notice}</p>
            {candidate && <div className="ink-actions">
              {candidate.nearest && <button type="button" onClick={() => commitCue({...candidate.cue, ...candidate.nearest}, false)}>Use nearest ink</button>}
              <button type="button" onClick={() => commitCue(candidate.cue, false)}>Keep position</button>
            </div>}
          </div>}
          <div className="ink-transport">
            <button type="button" onClick={togglePlay} aria-label={audio.playing ? "Pause" : "Play"} title={audio.playing ? "Pause" : "Play"}>
              <Icon name={audio.playing ? "pause" : "play"} size={16}/></button>
            <button type="button" aria-label="Previous frame" title="Previous frame" disabled={!frame} onClick={() => seek(frame - 1)}>−</button>
            <output aria-label="Scene time" aria-live="off">{timeLabel(frame / config.fps)}</output>
            <button type="button" aria-label="Next frame" title="Next frame" disabled={frame >= lastFrame} onClick={() => seek(frame + 1)}>+</button>
            {audio.selectedName && <button type="button" className="ink-sound" aria-label={audio.muted ? "Unmute soundtrack" : "Mute soundtrack"}
              aria-pressed={!audio.muted} title={audio.selectedName} onClick={() => void audio.setMuted(!audio.muted)}>
              <Icon name={audio.muted ? "mute" : "volume"} size={16}/></button>}
          </div>
          <input className="ink-seek" type="range" min={0} max={lastFrame} value={frame} aria-label="Scene playhead"
            aria-valuetext={timeLabel(frame / config.fps)} onChange={e => seek(Number(e.target.value))}/>
          <div className="ink-preview-modes" role="group" aria-label="Compare previews">
            <button type="button" onClick={() => compare(true)} aria-pressed={!reference && (original || !canCompare)}>Original</button>
            <button type="button" disabled={!canCompare} onClick={() => compare(false)} aria-pressed={!reference && !original && canCompare}>Scored</button>
          </div>
        </section>
        <section className="ink-cues" aria-label="Score cues">
          <div className="ink-cues-heading"><h3>Cues</h3><span>{count} / {maxInkCues}</span></div>
          <p>{count ? "Select a cue to see its effect and adjust the timing or area."
            : "Give up to three details their own moment in the reveal."}</p>
          {count > 0 && <ol className="ink-cue-list">{draft.cues.map((cue, index) =>
            <li key={cue.id}><button type="button" onClick={() => select(cue)} aria-pressed={selectedId === cue.id}
              aria-label={"Cue " + (index + 1) + " at " + timeLabel(cue.time)}>
              <span>Cue {index + 1}</span><span>{timeLabel(cue.time)}</span></button></li>
          )}</ol>}
          <div className="ink-actions">
            <button type="button" disabled={count >= maxInkCues} aria-pressed={placement === "add"} onClick={() => prepare("add")}>
              <Icon name="add" size={14}/> Add cue</button>
            <button type="button" disabled={count >= maxInkCues} aria-pressed={placement === "record"} onClick={record}>
              <Icon name={placement === "record" ? "pause" : "clock"} size={14}/>{placement === "record" ? "Stop recording" : "Record taps"}</button>
          </div>
          {!reference && <p className="ink-notice" role="status">{notice}</p>}
          {selected && <div className="ink-settings" key={selected.id} onPointerDownCapture={e => {
            if (e.target instanceof HTMLInputElement && e.target.type === "range") {
              dragging.current = "armed";
            }
          }}>
            {outsideTime && <p className="ink-warning">This cue needs more time to appear. Move its start before the final frame.</p>}
            {outsideCrop && <p className="ink-warning">This detail is outside the current frame. Move the cue to choose another spot.</p>}
            <div className="ink-time-field">
              <label>Start time <span className="ink-input-unit">
                <input aria-label="Cue start time" type="number" min={0} max={Math.max(0, lastFrame - 1) / config.fps} step="any"
                  key={selected.time} defaultValue={Number(selected.time.toFixed(4))} onFocus={e => e.currentTarget.select()}
                  onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}
                  onBlur={e => {
                    const value = e.currentTarget.valueAsNumber;
                    if (Number.isFinite(value) && Math.abs(asFrame(value) / config.fps - selected.time) > 1e-7) retime(asFrame(value));
                    const validFrame = Number.isFinite(value) && asFrame(value) < lastFrame;
                    e.currentTarget.value = String(Number((validFrame ? asFrame(value) / config.fps : selected.time).toFixed(4)));
                  }}/> s</span></label>
              <button type="button" onClick={() => retime(currentFrame())}>Set at playhead</button>
            </div>
            <Range label="Hold" min={.2} max={6} step={.1} value={selected.hold} unit=" s" onChange={hold => changeCue("hold", hold)}/>
            <Range label="Area" min={4} max={50} value={Math.round(selected.radius * 100)} unit="%" onChange={radius => changeCue("radius", radius / 100)}/>
            <div className="ink-actions">
              <button type="button" disabled={outsideTime || !draft.enabled} onClick={previewCue}><Icon name="play" size={14}/> Preview cue</button>
              <button type="button" aria-pressed={placement === "move"} onClick={() => prepare("move")}><Icon name="edit" size={14}/> Move cue</button>
              <button type="button" onClick={remove}>Remove cue</button>
            </div>
          </div>}
        </section>
      </div>
      <div className="ink-footer">
        {count > 0 && <label><input type="checkbox" checked={draft.enabled}
          onChange={e => { edit({...draft, enabled:e.target.checked}); preview(false); }}/> Enable score</label>}
        <button type="button" className="outline" disabled={!history.current.length} aria-label="Undo score edit" title="Undo score edit" onClick={undo}>
          <Icon name="undo" size={16}/></button>
        <button type="button" className="outline" onClick={onClose}>Cancel</button>
        <button type="button" className="primary" onClick={() => onApply(normalizeInkScore(draft))}>Apply score</button>
      </div>
    </div>
  </Dialog>;
}
