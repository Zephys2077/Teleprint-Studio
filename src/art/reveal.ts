export const revealStyles = [
  "authored",
  "atlas",
  "loom",
  "bloom",
  "roller",
  "darkroom",
] as const;
export type RevealStyle = (typeof revealStyles)[number];
export type PrintStyle = "bloom" | "roller" | "darkroom";

export function normalizeRevealStyle(value: unknown): RevealStyle {
  return revealStyles.find((style) => style === value) ?? "authored";
}

export const revealOptions = {
  authored: {
    name: "Artist’s sequence",
    description:
      "Follow the original strokes, shadows and color of this piece.",
  },
  atlas: {
    name: "Star atlas",
    description: "Silver stars find each other across the paper. Color gathers around each one.",
  },
  loom: {
    name: "Silk loom",
    description: "Fine silk threads catch the light, then cross and tighten into the picture.",
  },
  bloom: {
    name: "Ink bloom",
    description: "Pigment spreads across the paper in soft, uneven rings.",
  },
  roller: {
    name: "Roller proof",
    description: "A moving press lays down a narrow band of fresh ink.",
  },
  darkroom: {
    name: "Darkroom",
    description: "Tones emerge in silver before the original colors develop.",
  },
} as const;

export const revealDirections: Record<Exclude<RevealStyle, "authored">, readonly [string, string]> = {
  atlas: ["West to east", "East to west"],
  loom: ["Warp first", "Weft first"],
  bloom: ["Outward", "Inward"],
  roller: ["Left to right", "Right to left"],
  darkroom: ["Highlights first", "Shadows first"],
};

export function printPasses(
  style: RevealStyle,
  reverse = false,
): string[] | undefined {
  if (style === "authored") return;
  const middle = {
    atlas: [
      reverse ? "Eastern star" : "Western star",
      "Stars connect",
      "Color gathers",
    ],
    loom: [
      reverse ? "Weft threads" : "Warp threads",
      "The shuttle passes",
      "Silk tightens",
    ],
    bloom: [
      reverse ? "Outer edges" : "First drop",
      "Pigment spreads",
      "Ink settles",
    ],
    roller: [
      reverse ? "Right impression" : "Left impression",
      "Roller crosses",
      "Last impression",
    ],
    darkroom: [
      reverse ? "Deep shadows" : "First highlights",
      "Silver tones",
      "Color develops",
    ],
  }[style];
  return ["Blank frame", ...middle, "Finished print"];
}
