import type { Scene } from "../grid";
import { plate } from "../plates/marble/persephone";
import { printPortrait, type PortraitMotion } from "./portraitPrint";

export function traceTheLooseCurl(): PortraitMotion {
  return {
    at: [0.8, 0.485],
    radius: [0.17, 0.22],
    travel: [0.006, 0.004],
    light: 0.045,
    phase: 0.09,
    tint: 0.04,
  };
}

export function breatheThroughTheSilk(): PortraitMotion {
  return {
    at: [0.745, 0.795],
    radius: [0.23, 0.18],
    travel: [-0.002, -0.008],
    light: 0.044,
    phase: -0.12,
    tint: 0.07,
  };
}

export function liftThePomegranate(): PortraitMotion {
  return {
    at: [0.355, 0.775],
    radius: [0.215, 0.15],
    travel: [0.004, -0.017],
    light: 0.098,
    phase: 0,
    tint: 0.69,
  };
}

const motions = [
  traceTheLooseCurl(),
  breatheThroughTheSilk(),
  liftThePomegranate(),
];

export function renderPersephone(scene: Scene) {
  printPortrait(scene, plate, motions, 0x18151b);
}
