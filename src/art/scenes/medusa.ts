import type { Scene } from "../grid";
import { plate } from "../plates/marble/medusa";
import { printPortrait, type PortraitMotion } from "./portraitPrint";

function keepHerComposure(): PortraitMotion {
  return {
    at: [0.411, 0.427],
    radius: [0.17, 0.095],
    travel: [0, 0.003],
    light: -0.08,
    phase: 0.025,
    tint: 0.04,
  };
}

function partHerLips(): PortraitMotion {
  return {
    at: [0.533, 0.627],
    radius: [0.105, 0.083],
    travel: [0, 0.004],
    light: 0.09,
    phase: -0.07,
    tint: 0.06,
  };
}

function liftTheTempleCoil(): PortraitMotion {
  return {
    at: [0.797, 0.304],
    radius: [0.205, 0.165],
    travel: [0.011, -0.023],
    light: 0.16,
    tint: 0.23,
  };
}

const movement = [keepHerComposure(), partHerLips(), liftTheTempleCoil()];

export function renderMedusa(scene: Scene) {
  printPortrait(scene, plate, movement, 0x0b141b);
}
