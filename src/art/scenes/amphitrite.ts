import type { Scene } from "../grid";
import { plate } from "../plates/marble/amphitrite";
import { printPortrait, type PortraitMotion } from "./portraitPrint";

function traceTheHairpin(): PortraitMotion {
  return {
    at: [0.71, 0.23],
    radius: [0.15, 0.12],
    travel: [0, 0],
    light: 0.13,
    phase: -0.20,
    tint: 0.12,
  };
}

function raiseTheSeaLight(): PortraitMotion {
  return {
    at: [0.45, 0.84],
    radius: [0.23, 0.10],
    travel: [0, 0],
    light: 0.24,
    phase: -0.09,
    tint: 0.27,
  };
}

function carryTheRipple(): PortraitMotion {
  return {
    at: [0.36, 0.89],
    radius: [0.26, 0.12],
    travel: [0, 0],
    light: 0.33,
    phase: 0,
    tint: 0.39,
  };
}

const movements = [traceTheHairpin(), raiseTheSeaLight(), carryTheRipple()];

export function renderAmphitrite(scene: Scene) {
  printPortrait(scene, plate, movements, 0x0a171d);
}
