import { side, hem, sleeve } from "./duetMusic";
import { portraits, along, signal } from "./duetStreet";
import { orange, basin, paper } from "./soloCity";
import { sunpatch, spool, snow } from "./soloHome";

export const paintings = {
  side,
  hem,
  sleeve,
  portraits,
  along,
  signal,
  orange,
  basin,
  paper,
  sunpatch,
  spool,
  snow,
} as const;

export type PaintingId = keyof typeof paintings;
