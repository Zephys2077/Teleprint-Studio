export const codeScrollHighlightOptions = [
  { value: "off", label: "Stationary", description: "Marks the opening line of each drawing pass." },
  { value: "glide", label: "Glide", description: "Pauses on each line, then eases to the next." },
  { value: "step", label: "Step", description: "Advances one line at a time in crisp steps." },
  { value: "sweep", label: "Sweep", description: "Travels smoothly through the lines." },
] as const;

export type CodeScrollHighlight = (typeof codeScrollHighlightOptions)[number]["value"];

export function normalizeCodeScrollHighlight(value: unknown): CodeScrollHighlight {
  return codeScrollHighlightOptions.find((option) => option.value === value)?.value ?? "off";
}

export const codeBandTreatments = [
  { value: "block", label: "Band" },
  { value: "trail", label: "Trail" },
  { value: "outline", label: "Outline" },
] as const;

export interface CodeBandSettings {
  lines: number;
  treatment: (typeof codeBandTreatments)[number]["value"];
  strength: number;
  color: string;
  speed: number;
}

export const codeBandLimits = {
  lines: { min: 1, max: 5, step: 1 },
  strength: { min: 20, max: 100, step: 1 },
  speed: { min: 0.5, max: 2, step: 0.1 },
} as const;

export const defaultCodeBand: Readonly<CodeBandSettings> = Object.freeze({
  lines: 1,
  treatment: "block",
  strength: 65,
  color: "#83d8a8",
  speed: 1,
});

function boundedSetting(value: unknown, range: { min: number; max: number; step: number }, fallback: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  const scale = 1 / range.step;
  return Math.min(range.max, Math.max(range.min, Math.round(value * scale) / scale));
}

export function normalizeCodeBand(value: unknown): CodeBandSettings {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { ...defaultCodeBand };
  const input = value as Record<string, unknown>;
  const treatment = codeBandTreatments.find((item) => item.value === input.treatment);
  const color = typeof input.color === "string" ? input.color.trim() : "";
  return {
    lines: boundedSetting(input.lines, codeBandLimits.lines, defaultCodeBand.lines),
    treatment: treatment?.value ?? defaultCodeBand.treatment,
    strength: boundedSetting(input.strength, codeBandLimits.strength, defaultCodeBand.strength),
    color: /^#[a-f\d]{6}$/i.test(color) ? color.toLowerCase() : defaultCodeBand.color,
    speed: boundedSetting(input.speed, codeBandLimits.speed, defaultCodeBand.speed),
  };
}
