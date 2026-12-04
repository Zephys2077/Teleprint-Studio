import type { Scene } from "../grid";
import { plate } from "../plates/marble/daphne";
import { printPortrait, type PortraitMotion } from "./portraitPrint";

function lowerHerEyes(): PortraitMotion {
  return {
    at: [0.484, 0.452],
    radius: [0.136, 0.077],
    travel: [0, 0.004],
    light: -0.09,
    phase: 0.06,
    tint: 0.03,
  };
}

function combTheWaves(): PortraitMotion {
  return {
    at: [0.322, 0.352],
    radius: [0.19, 0.16],
    travel: [-0.003, 0.002],
    light: 0.105,
    phase: -0.075,
    tint: 0.16,
  };
}

function drawBreath(): PortraitMotion {
  return {
    at: [0.764, 0.815],
    radius: [0.305, 0.212],
    travel: [0.002, -0.013],
    light: 0.115,
    tint: 0.1,
  };
}

const movement = [lowerHerEyes(), combTheWaves(), drawBreath()];

export function renderDaphne(scene: Scene) {
  printPortrait(scene, plate, movement, 0x101614);
}
