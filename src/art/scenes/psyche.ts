import type { Scene } from "../grid";
import { plate } from "../plates/marble/psyche";
import { printPortrait, type PortraitMotion } from "./portraitPrint";

function searchTheDark(): PortraitMotion {
  return {
    at: [0.424, 0.406],
    radius: [0.128, 0.12],
    travel: [-0.001, 0.003],
    light: 0.1,
    phase: 0.025,
    tint: 0.14,
  };
}

function cupTheCasket(): PortraitMotion {
  return {
    at: [0.396, 0.676],
    radius: [0.215, 0.16],
    travel: [0.001, -0.005],
    light: 0.07,
    phase: -0.075,
    tint: 0.12,
  };
}

function tipTheGoldenLid(): PortraitMotion {
  return {
    at: [0.231, 0.49],
    radius: [0.16, 0.088],
    travel: [0.002, -0.017],
    light: 0.23,
    tint: 0.52,
  };
}

const movement = [searchTheDark(), cupTheCasket(), tipTheGoldenLid()];

export function renderPsyche(scene: Scene) {
  printPortrait(scene, plate, movement, 0x101522);
}
