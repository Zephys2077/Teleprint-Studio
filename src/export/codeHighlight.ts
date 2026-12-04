import { swatchColor } from "../art/swatchColor";
import { syntaxInk } from "./sourcePresentation";
import type { CodeTone } from "./codeTokens";

export { tokenizeCodeLines, type CodeTone, type CodeToken } from "./codeTokens";

export const codeHighlightOptions = [
  { value: "off", label: "Off", description: "Uses the studio’s original syntax colors." },
  { value: "scene", label: "Scene ink", description: "Draws its ink colors from the artwork palette." },
  { value: "phosphor", label: "Phosphor", description: "Mint and amber recall an early color terminal." },
  { value: "letterpress", label: "Letterpress", description: "Terracotta, cornflower and ochre echo a color print." },
] as const;

export type CodeHighlightPreset = (typeof codeHighlightOptions)[number]["value"];
export type CodeHighlightColors = Readonly<Record<CodeTone | "accent" | "activeRow" | "context", string>>;

export function normalizeCodeHighlight(value: unknown): CodeHighlightPreset {
  return codeHighlightOptions.find((option) => option.value === value)?.value ?? "off";
}

const fixed: Record<Exclude<CodeHighlightPreset, "scene">, CodeHighlightColors> = {
  off: { ...syntaxInk, accent: "#ee9b80", activeRow: "#29302a", context: "#95a198" },
  phosphor: {
    ink: "#dfebe1", keyword: "#84edb4", literal: "#f0cd85", call: "#a4dadb",
    accent: "#84edb4", activeRow: "#20362e", context: "#a0b9af",
  },
  letterpress: {
    ink: "#ede6dc", keyword: "#f2a184", literal: "#eed083", call: "#acbff1",
    accent: "#f2a184", activeRow: "#352c31", context: "#bbafa9",
  },
};

function toHex(rgb: number) {
  return "#" + rgb.toString(16).padStart(6, "0");
}

export function sceneHighlightColors(named: readonly string[], overrides?: readonly string[]): string[] {
  return named.map((color, index) => toHex(swatchColor(overrides?.[index], swatchColor(color, 0))));
}

function pigment(rgb: number) {
  const r = (rgb >> 16) & 255, g = (rgb >> 8) & 255, b = rgb & 255;
  const high = Math.max(r, g, b), chroma = high - Math.min(r, g, b);
  if (!chroma) return { hue: 0, chroma: 0 };
  const sector = high === r ? (g - b) / chroma : high === g ? 2 + (b - r) / chroma : 4 + (r - g) / chroma;
  return { hue: (sector * 60 + 360) % 360, chroma };
}

function hueDistance(a: number, b: number) {
  return Math.abs(((a - b + 540) % 360) - 180);
}

// Bounded lightness and saturation keep every scene ink readable on both code surfaces.
function tint(hue: number, saturation: number, lightness: number) {
  const amplitude = saturation * Math.min(lightness, 1 - lightness);
  const channel = (offset: number) => {
    const k = (offset + hue / 30) % 12;
    return Math.round(255 * (lightness - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return toHex((channel(0) << 16) | (channel(8) << 8) | channel(4));
}

const sceneThemes = new Map<string, CodeHighlightColors>();

export function resolveCodeHighlight(preset: unknown, colors: readonly string[] = []): CodeHighlightColors {
  const mode = normalizeCodeHighlight(preset);
  if (mode !== "scene") return fixed[mode];
  const swatches = colors.map((color) => swatchColor(color, -1)).filter((rgb) => rgb >= 0);
  const key = swatches.join(",");
  const cached = sceneThemes.get(key);
  if (cached) return cached;

  // The second swatch is the subject ink in the studio palettes. A vivid custom
  // swatch takes precedence when that subject ink is nearly neutral.
  const pigments = swatches.map(pigment);
  const brightestChroma = [...pigments].sort((a, b) => b.chroma - a.chroma)[0];
  const subject = pigments[1]?.chroma >= 22 ? pigments[1] : brightestChroma;
  const hasHue = Boolean(subject && subject.chroma >= 16);
  const main = hasHue ? subject.hue : 205;
  const candidates = pigments.filter((item) => item.chroma >= 16);
  // Prefer real companion hues; related fallback inks separate roles in a single-color scene.
  const companion = candidates.reduce((choice, item) =>
    hueDistance(main, item.hue) > hueDistance(main, choice) ? item.hue : choice, main);
  const call = hueDistance(main, companion) >= 46 ? companion : (main + 155) % 360;
  const separation = (hue: number) => Math.min(hueDistance(main, hue), hueDistance(call, hue));
  const third = candidates.reduce((choice, item) => separation(item.hue) > separation(choice) ? item.hue : choice, main);
  const midpoint = ((main + ((call - main + 540) % 360 - 180) / 2) + 360) % 360;
  const literal = separation(third) >= 42 ? third : (midpoint + 180) % 360;
  const saturation = hasHue ? 0.68 : 0.27;
  const keywordInk = tint(main, saturation, 0.77);
  const theme = {
    ink: tint(main, 0.14, 0.9),
    keyword: keywordInk,
    call: tint(call, saturation * 0.86, 0.78),
    literal: tint(literal, saturation * 0.94, 0.82),
    accent: keywordInk,
    activeRow: tint(main, 0.19, 0.175),
    context: tint(main, 0.13, 0.69),
  };
  // Browsing with a native color picker may produce hundreds of intermediate palettes.
  if (sceneThemes.size >= 64) sceneThemes.delete(sceneThemes.keys().next().value!);
  sceneThemes.set(key, theme);
  return theme;
}
