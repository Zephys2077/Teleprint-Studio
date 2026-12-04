import type { Scene } from "../grid";
import { reflectedLight, returnToOpening, roomTone } from "./duetTiming";
import { renderFifthPlate } from "./fifthPlate";
import { easeBetween } from "./gesture";

function raiseHisHand(time: number, replyDelay: number) {
  const shoulder = easeBetween(2.5 - 0.8 * replyDelay, 5.5, time);
  const wrist = easeBetween(4.8 - replyDelay, 6.85 - replyDelay, time);
  return 0.16 + 0.13 * shoulder + 0.17 * wrist;
}

function waitForReply(time: number, replyDelay: number) {
  const handAtTheGlass = 8.6 + 1.9 * replyDelay;
  const reach = easeBetween(handAtTheGlass - 2.1, handAtTheGlass, time);
  return 0.18 * reach;
}

function touchTheGlass(time: number, replyDelay: number) {
  const contact =
    raiseHisHand(time, replyDelay) + waitForReply(time, replyDelay);
  const hisWristLowers = easeBetween(11, 14.1, time);
  const herPalmLingers = easeBetween(13.7, 16.6, time);
  return contact + 0.18 * hisWristLowers + 0.15 * herPalmLingers;
}

export function renderSignalDelay(scene: Scene) {
  const time = scene.time % 20;
  const screenGlow = scene.value.screenGlow / 100;
  const light = reflectedLight(
    0.32 + 0.34 * screenGlow,
    roomTone(time, 3),
    scene.sound,
  );
  const printStrength =
    easeBetween(14.1, 15.85, time) * (1 - easeBetween(16.45, 19.15, time));
  renderFifthPlate(
    scene,
    "signal",
    touchTheGlass(time, scene.value.replyDelay / 100),
    light,
    {
      screenGlow,
      seaSwell: roomTone(time, 3, -0.24),
      printStrength,
      resetMix: returnToOpening(time),
    },
  );
}
