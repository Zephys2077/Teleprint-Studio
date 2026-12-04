import type { Scene } from "../grid";
import { reflectedLight, returnToOpening, roomTone } from "./duetTiming";
import { renderFifthPlate } from "./fifthPlate";
import { easeBetween } from "./gesture";

function paceCarriage(time: number, carriagePace: number) {
  const firstStride = easeBetween(1.6, 5.6 - carriagePace, time);
  const nextStride = easeBetween(4.1 - 0.5 * carriagePace, 7.45, time);
  return 0.16 + 0.11 * firstStride + 0.12 * nextStride;
}

function raisePalms(time: number, carriagePace: number) {
  const reach = easeBetween(6.7 - 0.75 * carriagePace, 9.5, time);
  return (0.18 + 0.044 * carriagePace) * reach;
}

function alignPalms(time: number, carriagePace: number) {
  const together =
    paceCarriage(time, carriagePace) + raisePalms(time, carriagePace);
  const lastStride = easeBetween(9.65, 11.25, time);
  const windowMovesOn =
    0.78 * easeBetween(10.95, 16.6 - 1.15 * carriagePace, time) +
    0.22 * easeBetween(14.4, 18.8, time);
  return (
    together +
    0.029 * lastStride +
    (0.35 - 0.044 * carriagePace) * windowMovesOn
  );
}

export function renderAlongside(scene: Scene) {
  const time = scene.time % 20;
  const platformLight = scene.value.platformLight / 100;
  const light = reflectedLight(
    platformLight,
    roomTone(time, 2, -0.17),
    scene.sound,
  );
  renderFifthPlate(
    scene,
    "along",
    alignPalms(time, scene.value.carriagePace / 100),
    light,
    {
      platformLight,
      resetMix: returnToOpening(time),
    },
  );
}
