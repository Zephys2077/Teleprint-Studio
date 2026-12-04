import type { Scene } from "../grid";
import { reflectedLight, returnToOpening, roomTone } from "./duetTiming";
import { renderFifthPlate } from "./fifthPlate";
import { easeBetween } from "./gesture";

function steadyTheCuff(time: number, handPause: number) {
  const firstTry = easeBetween(1.4, 4.25, time);
  const tryAgain = easeBetween(
    4.65 + 1.2 * handPause,
    7.55 + 0.6 * handPause,
    time,
  );
  return 0.16 + 0.085 * firstTry + 0.12 * tryAgain;
}

function makeRoomForHer(time: number, handPause: number) {
  const fingersMoveAside = easeBetween(
    6.85 + handPause,
    9.8 + 0.65 * handPause,
    time,
  );
  const wifeReaches = easeBetween(8.9 + 0.65 * handPause, 11.3, time);
  return (
    steadyTheCuff(time, handPause) +
    0.145 * fingersMoveAside +
    0.12 * wifeReaches
  );
}

function guideTheButton(time: number, handPause: number) {
  const buttonThroughSlit = easeBetween(11.12 + 0.38 * handPause, 12.7, time);
  const palmOverFingers = easeBetween(12.8, 16.15, time);
  return (
    makeRoomForHer(time, handPause) +
    0.145 * buttonThroughSlit +
    0.165 * palmOverFingers
  );
}

export function renderPearlButton(scene: Scene) {
  const time = scene.time % 20;
  const lamplight = scene.value.lamplight / 100;
  const quiltBreath = roomTone(time, 4, -0.07);
  const light = reflectedLight(lamplight, 0.55 * quiltBreath, scene.sound);
  const pearlLight = 0.2 + lamplight * (0.46 + 0.29 * roomTone(time, 2, -0.38));
  renderFifthPlate(
    scene,
    "sleeve",
    guideTheButton(time, scene.value.handPause / 100),
    light,
    {
      quiltBreath,
      pearlLight,
      resetMix: returnToOpening(time),
    },
  );
}
