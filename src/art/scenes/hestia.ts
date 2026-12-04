import type { Scene } from "../grid";
import { plate } from "../plates/marble/hestia";
import { printPortrait, type PortraitMotion } from "./portraitPrint";

function warmTheJaw(): PortraitMotion {
  return {
    at: [0.56, 0.47],
    radius: [0.23, 0.17],
    travel: [0, 0],
    light: 0.11,
    phase: -0.12,
    tint: 0.17,
  };
}

function liftTheLinen(): PortraitMotion {
  return {
    at: [0.26, 0.77],
    radius: [0.23, 0.15],
    travel: [0, -0.007],
    light: 0.12,
    phase: -0.06,
    tint: 0.15,
  };
}

function bringEmberlight(): PortraitMotion {
  return {
    at: [0.34, 0.74],
    radius: [0.29, 0.17],
    travel: [0, 0],
    light: 0.24,
    phase: 0,
    tint: 0.47,
  };
}

const movements = [warmTheJaw(), liftTheLinen(), bringEmberlight()];

export function renderHestia(scene: Scene) {
  printPortrait(scene, plate, movements, 0x190f18);
}
