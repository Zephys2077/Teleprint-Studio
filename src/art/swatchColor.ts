import { hex } from "./grid";

/** Read a user-edited swatch using the same rules as the artwork palette. */
export function swatchColor(candidate: unknown, fallback: number): number {
  if (typeof candidate !== "string") return fallback;
  const value = candidate.trim();
  if (/^#[0-9a-f]{6}$/i.test(value)) return hex(value);
  if (/^#[0-9a-f]{3}$/i.test(value)) {
    return hex("#" + [...value.slice(1)].map((digit) => digit + digit).join(""));
  }
  return fallback;
}
