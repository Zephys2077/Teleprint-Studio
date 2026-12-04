import type { Scene } from "../grid";
import { plate } from "../plates/marble/selene";
import { printPortrait, type PortraitMotion } from "./portraitPrint";

function wakeNightSilk(): PortraitMotion {
  return {
    at: [0.20, 0.84],
    radius: [0.22, 0.14],
    travel: [-0.002, -0.009],
    light: 0.09,
    phase: -0.11,
    tint: 0.08,
  };
}

function catchTheClasp(): PortraitMotion {
  return {
    at: [0.29, 0.79],
    radius: [0.15, 0.10],
    travel: [0, 0],
    light: 0.21,
    phase: -0.06,
    tint: 0.19,
  };
}

function silverTheCrescent(): PortraitMotion {
  return {
    at: [0.49, 0.115],
    radius: [0.11, 0.082],
    travel: [0, 0],
    light: 0.39,
    phase: 0,
    tint: 0.44,
  };
}

const movements = [wakeNightSilk(), catchTheClasp(), silverTheCrescent()];

export function renderSelene(scene: Scene) {
  printPortrait(scene, plate, movements, 0x0b1120);
}
