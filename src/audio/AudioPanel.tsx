import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import { features, type AudioSettings, type SceneControl } from "./model";
import type { StudioAudio } from "./useStudioAudio";
import { sceneDirections } from "../actionCues";
import { Icon } from "../Icons";
import { timeLabel } from "../project";
import "./audio.css";

const featureNames = {
  bass: "Bass energy",
  mid: "Midrange energy",
  treble: "Treble energy",
  onset: "Onsets + markers",
  level: "Overall level",
};
function Numeric({
  label,
  value,
  max,
  min,
  step = 0.01,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  min: number;
  step?: number;
  onChange: (v: number) => void;
}) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState("");
  const cancelled = useRef(false);
  return (
    <label className="au-number">
      <span>{label}</span>
      <input
        type="number"
        step={step}
        min={min}
        max={max}
        value={focused ? draft : Number(value.toFixed(3))}
        onFocus={(e) => {
          setDraft(String(Number(value.toFixed(3))));
          setFocused(true);
          e.currentTarget.select();
        }}
        onChange={(e) => setDraft(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            e.preventDefault();
            cancelled.current = true;
            e.currentTarget.blur();
          }
        }}
        onBlur={() => {
          const n = Number(draft);
          if (!cancelled.current && draft.trim() && Number.isFinite(n)) {
            const snapped = min + Math.round((n - min) / step) * step;
            const next = Number(Math.max(min, Math.min(max, snapped)).toFixed(3));
            if (next !== value) onChange(next);
          }
          cancelled.current = false;
          setFocused(false);
        }}
      />
    </label>
  );
}
function Check({
  label,
  checked,
  change,
}: {
  label: string;
  checked: boolean;
  change: (v: boolean) => void;
}) {
  return (
    <label className="au-check">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => change(e.currentTarget.checked)}
      />
      <span>{label}</span>
    </label>
  );
}
function Slider({
  label,
  value,
  max,
  min = 0,
  step = 0.01,
  unit = "",
  change,
  display,
}: {
  label: string;
  value: number;
  max: number;
  min?: number;
  step?: number;
  unit?: string;
  change: (v: number) => void;
  display?: string;
}) {
  return (
    <label className="au-slider">
      <span>
        {label}
        <output>{display || Number(value.toFixed(2)) + unit}</output>
      </span>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={display || Number(value.toFixed(2)) + unit}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => change(Number(e.currentTarget.value))}
      />
    </label>
  );
}
function Detail({
  label,
  children,
  open,
}: {
  label: string;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details className="au-detail" open={open}>
      <summary>{label}</summary>
      <div className="au-detail-body">{children}</div>
    </details>
  );
}

export function AudioPanel({
  audio: a,
  controls,
  sceneId,
}: {
  audio: StudioAudio;
  controls: SceneControl[];
  sceneId?: string;
}) {
  const sequence = useId();
  const relinking = useRef(false);
  const repeatedNames = useMemo(() => {
    const seen = new Set<string>();
    const repeated = new Set<string>();
    for (const track of a.tracks) {
      if (seen.has(track.name)) repeated.add(track.name);
      seen.add(track.name);
    }
    return repeated;
  }, [a.tracks]);
  const s = a.settings;
  const suggestion = sceneId ? sceneDirections[sceneId]?.sound : undefined;
  const suggestedRoute = suggestion ? {
    enabled: true, feature: suggestion.feature, target: suggestion.target,
    depth: suggestion.depth, attack: 0.08, release: 0.42,
    threshold: 0.04, sensitivity: 1, invert: false,
  } : undefined;
  const usingSuggestion = suggestedRoute && Object.entries(suggestedRoute)
    .every(([key, value]) => s[key as keyof AudioSettings] === value);
  const change = (patch: Partial<AudioSettings>) => a.setSettings(patch);
  const crop = (title: string, values: Partial<AudioSettings>) => (
    <button type="button" className="au-link" onClick={() => change(values)}>
      {title}
    </button>
  );
  const openFiles = () => {
    relinking.current = false;
    a.fileInput.current?.click();
  };
  return (
    <section className="audio-panel" aria-label="Audio settings">
      <input
        ref={a.fileInput}
        type="file"
        multiple
        accept="audio/*,.flac,.mp3,.wav"
        hidden
        onChange={(e) => {
          const files = Array.from(e.currentTarget.files || []);
          e.currentTarget.value = "";
          if (files.length) void a.importFiles(files, false, relinking.current);
          relinking.current = false;
        }}
      />
      <input
        ref={(el) => {
          a.folderInput.current = el;
          if (el) el.setAttribute("webkitdirectory", "");
        }}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.currentTarget.files || []);
          e.currentTarget.value = "";
          if (files.length) void a.importFiles(files, true);
        }}
      />
      <div className="audio-source">
        <h2>Soundtrack</h2>
        <div className="au-import">
          <button type="button" onClick={() => void a.openFolder()}>
            <Icon name="folder" size={15} /> Open folder
          </button>
          <button type="button" onClick={openFiles}>
            <Icon name="add" size={15} /> Add files
          </button>
        </div>
        {a.selectedName || a.tracks.length ? (
          <div className="au-track">
            <label htmlFor={sequence}>Current track</label>
            <select
              id={sequence}
              value={a.selectedId}
              onChange={(e) => void a.selectTrack(e.currentTarget.value)}
            >
              {!a.selectedId && <option value="">Choose a track</option>}
              {a.selectedId && !a.tracks.some((t) => t.id === a.selectedId) && (
                <option value={a.selectedId}>{a.selectedName}</option>
              )}
              {a.tracks.map((t) => (
                <option key={t.id} value={t.id}>
                  {repeatedNames.has(t.name) ? t.id : t.name}
                </option>
              ))}
            </select>
            <div className="au-meta">
              {a.wav ? (
                <span>{timeLabel(a.trackDuration)} · 48 kHz stereo</span>
              ) : (
                <span>{a.busy ? "Opening…" : a.selectedId ? "Select the original file to relink." : "Choose a track from your library."}</span>
              )}
              {a.folderName && (
                <button
                  type="button"
                  className="au-link"
                  title={"Refresh " + a.folderName}
                  onClick={() => void a.refresh()}
                >
                  Refresh
                </button>
              )}
            </div>
          </div>
        ) : (
          <p className="au-help">
            Open a folder or add an MP3, FLAC or WAV from your device.
          </p>
        )}
        {a.busy && (
          <p role="status" className="au-status">
            {a.busy}
          </p>
        )}
        {a.error && (
          <p role="alert" className="au-error">
            {a.error}
          </p>
        )}
        {a.error && a.selectedName && (
          <button
            type="button"
            className="au-link"
            onClick={() => {
              relinking.current = true;
              a.fileInput.current?.click();
            }}
          >
            Relink track
          </button>
        )}
        <div className="au-monitor">
          <button
            type="button"
            disabled={!a.wav}
            aria-pressed={!a.muted}
            onClick={() => void a.setMuted(!a.muted)}
          >
            <Icon name={a.muted ? "mute" : "volume"} size={15} />
            {a.muted ? "Unmute preview" : "Mute preview"}
          </button>
          {a.selectedName ? (
            <button type="button" className="au-link" onClick={a.clear}>
              Remove track
            </button>
          ) : (
            <button
              type="button"
              className="au-link"
              onClick={() => void a.loadDemo()}
            >
              Use example
            </button>
          )}
        </div>
        <Check
          checked={s.includeSound}
          change={(includeSound) => change({ includeSound })}
          label="Include soundtrack in export"
        />
      </div>
      <Detail label="Trim and timing">
        {!a.wav && <p className="au-help">Open a track to set its in and out points.</p>}
        <fieldset className="au-timing" disabled={!a.wav} aria-label="Track timing">
          <div className="au-pair">
            <Numeric
              label="In (s)"
              min={0}
              max={Math.max(0, s.trimEnd - 0.01)}
              value={s.trimStart}
              onChange={(trimStart) => change({ trimStart })}
            />
            <Numeric
              label="Out (s)"
              min={s.trimStart + 0.01}
              max={a.trackDuration || s.trimEnd + 0.01}
              value={s.trimEnd}
              onChange={(trimEnd) => change({ trimEnd })}
            />
          </div>
          <Numeric
            label="Track offset (s)"
            min={-Math.max(a.trackDuration, a.duration)}
            max={a.duration}
            value={s.offset}
            onChange={(offset) => change({ offset })}
          />
          <Check
            label="Loop trimmed audio"
            checked={s.loop}
            change={(loop) => change({ loop })}
          />
          {crop("Reset timing", {
            trimStart: 0,
            trimEnd: a.trackDuration,
            offset: 0,
            loop: false,
          })}
        </fieldset>
      </Detail>
      <Detail label="Audio mapping" open>
        <Check
          label="Audio reactivity"
          checked={s.enabled}
          change={(enabled) => change({ enabled })}
        />
        {suggestion && suggestedRoute && (
          <div className="sound-suggestion">
            <p>{suggestion.description}</p>
            <button type="button" className="au-link" disabled={usingSuggestion}
              onClick={() => change(suggestedRoute)}>
              {usingSuggestion ? "Suggested mapping applied" : "Apply suggested mapping"}
            </button>
          </div>
        )}
        <label className="au-select">
          Listen for
          <select
            value={s.feature}
            onChange={(e) =>
              change({
                feature: e.currentTarget.value as AudioSettings["feature"],
              })
            }
          >
            <option value="auto">
              Preset default · {featureNames[a.resolvedFeature]}
            </option>
            {features.map((feature) => (
              <option key={feature} value={feature}>
                {featureNames[feature]}
              </option>
            ))}
          </select>
        </label>
        <label className="au-select">
          Move
          <select
            value={controls.some((c) => c.key === s.target) ? s.target : ""}
            onChange={(e) => change({ target: e.currentTarget.value })}
          >
            <option value="">Preset accent (default)</option>
            {controls.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <Slider
          label="Amount"
          max={1}
          value={s.depth}
          display={Math.round(s.depth * 100) + "%"}
          change={(depth) => change({ depth })}
        />
        <Check
          label="Invert movement"
          checked={s.invert}
          change={(invert) => change({ invert })}
        />
      </Detail>
      <Detail label="Response envelope">
        <Slider
          label="Sensitivity"
          min={0.1}
          max={4}
          value={s.sensitivity}
          unit="×"
          change={(sensitivity) => change({ sensitivity })}
        />
        <Slider
          label="Silence threshold"
          max={0.95}
          value={s.threshold}
          display={Math.round(s.threshold * 100) + "%"}
          change={(threshold) => change({ threshold })}
        />
        <Slider
          label="Attack"
          max={1}
          value={s.attack}
          display={Math.round(s.attack * 1000) + " ms"}
          change={(attack) => change({ attack })}
        />
        <Slider
          label="Release"
          min={0.01}
          max={2}
          value={s.release}
          display={Math.round(s.release * 1000) + " ms"}
          change={(release) => change({ release })}
        />
      </Detail>
      <Detail label="Beat markers">
        <button type="button" className="au-link" onClick={() => a.addMarker()}>
          Add marker at playhead
        </button>
        {a.markers.map((t) => (
          <div key={t} className="au-marker">
            <button type="button" className="au-link" onClick={() => a.seek(t)}>
              {timeLabel(t)}
            </button>
            <button
              type="button"
              className="au-link"
              aria-label={"Remove marker at " + timeLabel(t)}
              onClick={() => a.removeMarker(t)}
            >
              Remove
            </button>
          </div>
        ))}
      </Detail>
    </section>
  );
}
