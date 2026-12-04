import { useId } from "react";
import {
  revealDirections,
  revealOptions,
  type RevealStyle,
} from "./art/reveal";
import "./revealControls.css";

const impressions: Record<RevealStyle, string> = {
  authored: "   /\n .' \n/_  ",
  atlas: "   *\n*./ \n  * ",
  loom: "| | \n+-+-\n| | ",
  bloom: " .: \n( @)\n ': ",
  roller: "|::.\n|::.\n|::.",
  darkroom: "..::\n::++\n++##",
};

const techniques = [
  { family: "Light and thread", styles: ["atlas", "loom"] },
  { family: "Print techniques", styles: ["bloom", "roller", "darkroom"] },
] as const;

export function RevealControls({
  style,
  reverse,
  onChange,
}: {
  style: RevealStyle;
  reverse: boolean;
  onChange: (style: RevealStyle, reverse: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="reveal-controls">
      <div className="reveal-choice">
        <div className="reveal-title">
          <span aria-hidden="true" className="reveal-impression">{impressions[style]}</span>
          <label htmlFor={id}>Reveal style</label>
        </div>
        <select
          id={id}
          value={style}
          aria-describedby={id + "-description"}
          onChange={(event) =>
            onChange(event.target.value as RevealStyle, false)
          }
        >
          <option value="authored">{revealOptions.authored.name}</option>
          {techniques.map(({family, styles}) => (
            <optgroup key={family} label={family}>
              {styles.map(value => <option value={value} key={value}>{revealOptions[value].name}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      <p id={id + "-description"}>{revealOptions[style].description}</p>
      {style !== "authored" && (
        <fieldset className="reveal-direction">
          <legend>{style === "darkroom" ? "Tonal order" : style === "loom" ? "Thread order" : "Direction"}</legend>
          {revealDirections[style].map((label, index) => (
            <label key={label}>
              <input
                type="radio"
                name={id + "-direction"}
                checked={reverse === (index === 1)}
                onChange={() => onChange(style, index === 1)}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}
