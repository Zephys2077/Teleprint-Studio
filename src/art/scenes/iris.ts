import type { Scene } from "../grid";
import { plate } from "../plates/marble/iris";
import { printPortrait, type PortraitMotion } from "./portraitPrint";

function catchTheRibbon(): PortraitMotion {
  return {
    at: [0.52, 0.23],
    radius: [0.21, 0.055],
    travel: [0, 0],
    light: 0.12,
    phase: -0.22,
  };
}

function loosenTheCurl(): PortraitMotion {
  return {
    at: [0.25, 0.68],
    radius: [0.22, 0.12],
    travel: [-0.011, -0.008],
    light: 0.10,
    phase: -0.10,
  };
}

function lightTheFastening(): PortraitMotion {
  return {
    at: [0.28, 0.76],
    radius: [0.18, 0.10],
    travel: [0.002, -0.003],
    light: 0.23,
    tint: 0.25,
  };
}

const movements = [catchTheRibbon(), loosenTheCurl(), lightTheFastening()];

export function renderHebe(scene: Scene) {
  printPortrait(scene, plate, movements, 0x18131a);
}
