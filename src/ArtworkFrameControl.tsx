import { useId } from "react";
import { artworkFrames, frameTitles, normalizeArtworkFrame, type ArtworkFrame } from "./art/artworkFrame";
import { Icon } from "./Icons";
import "./artworkFrame.css";

const notes: Record<ArtworkFrame, string> = {
  bleed: "The artwork fills the canvas from edge to edge.",
  mount: "Ivory stock with a coral tab and the studio imprint below the artwork.",
  etching: "A dark bronze frame with copper rails and a matching studio imprint.",
  lunar: "A midnight-blue frame with mint markings and a silver studio imprint.",
};

function FrameSwatch({ frame }: { frame: ArtworkFrame }) {
  return <i className={"print-frame-swatch " + frame} aria-hidden="true" />;
}

export function ArtworkFrameControl({ value, onChange, compact = false }: {
  value: ArtworkFrame;
  onChange: (value: ArtworkFrame) => void;
  compact?: boolean;
}) {
  const groupId = useId();
  if (compact) {
    return (
      <label className="print-frame-control print-frame-compact" htmlFor={groupId}>
        <span className="print-frame-label">Artwork frame</span>
        <span className="print-frame-picker">
          <FrameSwatch frame={value} />
          <select id={groupId} value={value}
            onChange={event => onChange(normalizeArtworkFrame(event.target.value))}>
            {artworkFrames.map(frame => <option key={frame} value={frame}>{frameTitles[frame]}</option>)}
          </select>
          <Icon name="chevron" size={13} />
        </span>
      </label>
    );
  }
  return (
    <div className="print-frame-control" role="group" aria-labelledby={groupId}>
      <span id={groupId} className="print-frame-label">Artwork frame</span>
      <div className="print-frame-options">
        {artworkFrames.map(frame => (
          <button type="button" key={frame} aria-pressed={frame === value}
            onClick={() => { if (frame !== value) onChange(frame); }}>
            <FrameSwatch frame={frame} />
            {frameTitles[frame]}
          </button>
        ))}
      </div>
      <p className="print-frame-note">{notes[value]}</p>
    </div>
  );
}
