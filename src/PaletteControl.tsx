import { useId } from "react";
import type { Preset } from "./art/model";
import { Icon } from "./Icons";
import type { SceneEdit } from "./project";
import "./paletteControl.css";

interface PaletteControlProps {
  palettes: Preset["palettes"];
  edit: SceneEdit;
  originalImage: boolean;
  onChange: (changes: Partial<SceneEdit>) => void;
}

export function PaletteControl({ palettes, edit, originalImage, onChange }: PaletteControlProps) {
  const group = useId();
  const selected = palettes[edit.palette] ? edit.palette : 0;
  const palette = palettes[selected];
  const colors = palette.colors.map((color, i) => edit.colorOverrides?.[i] ?? color);
  const customized = colors.some((color, i) => color.toLowerCase() !== palette.colors[i].toLowerCase());

  function editInk(index: number, color: string) {
    const next = [...colors];
    next[index] = color;
    const restored = next.every((ink, i) => ink.toLowerCase() === palette.colors[i].toLowerCase());
    onChange({ colorOverrides: restored ? undefined : next });
  }

  return (
    <section className="ink-picker" aria-label="Artwork colors">
      <details>
        <summary>
          <strong>Color palette</strong>
          <span>{palette.name}{customized && " · Edited"}</span>
          <Icon name="chevron" size={15} />
        </summary>
        <fieldset className="ink-editions">
          <legend>Choose a color palette</legend>
          {palettes.map((option, i) => (
            <label key={option.name} className="ink-edition">
              <input type="radio" name={group} value={i} checked={selected === i}
                onChange={() => onChange({ palette: i, colorOverrides: undefined })} />
              <span className="ink-sample" aria-hidden="true">
                {option.colors.map((color, index) => <i key={index} style={{ backgroundColor: color }} />)}
              </span>
              <span className="ink-name">{option.name}</span>
              <span className="ink-check" aria-hidden="true"><Icon name="save" size={13} /></span>
            </label>
          ))}
        </fieldset>
      </details>
      <div className="ink-custom-heading">
        <span>{originalImage && selected === 0 && !customized ? "Image colors · edit to tint" : "Edit individual inks"}</span>
        {customized && <button type="button" onClick={() => onChange({ colorOverrides: undefined })}>
          <Icon name="reset" size={12} /> Reset inks
        </button>}
      </div>
      <div className="ink-wells" role="group" aria-label={palette.name + " inks"}>
        {colors.map((color, index) => (
          <label key={index} style={{ backgroundColor: color }} title={"Edit ink " + (index + 1) + " · " + color}>
            <input type="color" aria-label={"Palette color " + (index + 1)} value={color}
              onChange={event => editInk(index, event.target.value)} />
          </label>
        ))}
      </div>
    </section>
  );
}
