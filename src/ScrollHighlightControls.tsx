import { useId, type CSSProperties } from "react";
import { Icon } from "./Icons";
import { Range } from "./WorkspaceParts";
import {
  codeBandLimits,
  codeBandTreatments,
  codeScrollHighlightOptions,
  defaultCodeBand,
  normalizeCodeScrollHighlight,
  type CodeBandSettings,
  type CodeScrollHighlight,
} from "./export/codeScrollHighlight";
import "./scrollHighlight.css";

const bandHints = {
  block: "A continuous strip holds the selected lines together.",
  trail: "The leading line carries the most ink. The lines behind it fade.",
  outline: "Fine rules frame the passage and leave the lettering clear.",
};

const swatches = [
  { name: "Mint", color: defaultCodeBand.color },
  { name: "Amber", color: "#efa85e" },
  { name: "Cornflower", color: "#9aaef0" },
  { name: "Coral", color: "#e89586" },
];

interface Props {
  motion: CodeScrollHighlight;
  band: CodeBandSettings;
  includeCode: boolean;
  canPreview: boolean;
  onMotion: (motion: CodeScrollHighlight) => void;
  onBand: (delta: Partial<CodeBandSettings>) => void;
  onPreview: () => void;
}

export function ScrollHighlightControls({ motion, band, includeCode, canPreview, onMotion, onBand, onPreview }: Props) {
  const group = useId();
  const customized = (Object.keys(defaultCodeBand) as (keyof CodeBandSettings)[])
    .some((key) => band[key] !== defaultCodeBand[key]);

  return (
    <section className="highlight-control code-band-control" aria-label="Scroll highlight settings">
      <label className="field" htmlFor="scroll-highlight">
        Scroll highlight
        <select
          id="scroll-highlight"
          aria-describedby="scroll-highlight-hint"
          value={motion}
          onChange={(event) => onMotion(normalizeCodeScrollHighlight(event.target.value))}
        >
          {codeScrollHighlightOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <p className="highlight-caption" id="scroll-highlight-hint">
        {codeScrollHighlightOptions.find(({ value }) => value === motion)?.description}
        {!includeCode && " Turn on “Include in composition” to see the highlight."}
      </p>

      <fieldset className="band-choice">
        <legend>Lines</legend>
        <div className="band-lines">
          {[1, 2, 3, 4, 5].map((lines) => (
            <label key={lines} title={lines === 1 ? "One printed line" : "Up to " + lines + " visible lines"}>
              <input type="radio" name={group + "-lines"} aria-label={lines + (lines === 1 ? " line" : " lines")}
                checked={band.lines === lines} onChange={() => onBand({ lines })} />
              <span>{lines}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="band-choice" aria-describedby={group + "-treatment-hint"}>
        <legend>Treatment</legend>
        <div className="band-treatments">
          {codeBandTreatments.map(({ value, label }) => (
            <label key={value}>
              <input type="radio" name={group + "-treatment"} checked={band.treatment === value}
                onChange={() => onBand({ treatment: value })} />
              <span>
                <i className={"band-mark band-mark-" + value} aria-hidden="true"><i /></i>
                {label}
              </span>
            </label>
          ))}
        </div>
        <p className="band-hint" id={group + "-treatment-hint"}>{bandHints[band.treatment]}</p>
      </fieldset>

      <details className="band-tuning">
        <summary><Icon name="sliders" size={14} /> Fine adjustments <Icon name="chevron" size={14} /></summary>
        <div className="band-tint">
          <div className="band-tint-heading">
            <label htmlFor={group + "-tint"}>Highlight tint</label>
            <span>{band.color.toUpperCase()}</span>
          </div>
          <div className="band-tint-options">
            {swatches.map(({ name, color }) => (
              <button type="button" key={name} aria-label={name + " tint"} title={name}
                aria-pressed={band.color === color} style={{ "--sample": color } as CSSProperties}
                onClick={() => onBand({ color })}>
                <span aria-hidden="true" />
              </button>
            ))}
            <label className="band-custom-tint" data-custom={!swatches.some(({ color }) => color === band.color) || undefined}>
              <input id={group + "-tint"} type="color" aria-label="Custom highlight tint"
                value={band.color} onChange={(event) => onBand({ color: event.target.value })} />
              <i aria-hidden="true" style={{ backgroundColor: band.color }} />
              <span>Custom</span>
            </label>
          </div>
        </div>
        <Range label="Highlight strength" value={band.strength} {...codeBandLimits.strength}
          unit="%" onChange={(strength) => onBand({ strength })} />
        {motion !== "off" && (
          <Range label="Highlight speed" value={band.speed} {...codeBandLimits.speed}
            unit="×" onChange={(speed) => onBand({ speed })} />
        )}
        <button type="button" className="band-reset text-button" disabled={!customized}
          onClick={() => onBand({ ...defaultCodeBand })}>
          <Icon name="reset" size={13} /> Reset band settings
        </button>
      </details>
      {motion !== "off" && canPreview && (
        <button type="button" className="text-button scroll-highlight-preview" onClick={onPreview}>
          <Icon name="play" size={13} /> Preview highlight
        </button>
      )}
    </section>
  );
}
