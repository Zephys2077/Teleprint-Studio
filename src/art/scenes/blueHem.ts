import type { Scene } from "../grid";
import { reflectedLight, returnToOpening, roomTone } from "./duetTiming";
import { renderFifthPlate } from "./fifthPlate";
import { easeBetween } from "./gesture";

function noticeTheSnag(time: number) {
  const clothTakesWeight = easeBetween(1.8, 4.85, time);
  return 0.16 + 0.095 * clothTakesWeight;
}

function kneelAtTheStep(time: number) {
  const bendKnee = easeBetween(4.4, 8.15, time);
  const fingersFindSeam = easeBetween(7.1, 9.65, time);
  return noticeTheSnag(time) + 0.23 * bendKnee + 0.145 * fingersFindSeam;
}

function freeTheSilk(time: number, silkSlack: number) {
  const slipFree = easeBetween(9.7, 11.25 - 0.4 * silkSlack, time);
  const takeHerHand = easeBetween(10.95, 13.8, time);
  const standTogether = easeBetween(12.9, 15.9, time);
  return (
    kneelAtTheStep(time) +
    0.126 * slipFree +
    0.096 * takeHerHand +
    0.108 * standTogether
  );
}

export function renderBlueHem(scene: Scene) {
  const time = scene.time % 20;
  const silkSlack = scene.value.silkSlack / 100;
  const stepLight = scene.value.stepLight / 100;
  const light = reflectedLight(
    stepLight,
    roomTone(time, 1, -0.27),
    scene.sound,
  );
  renderFifthPlate(scene, "hem", freeTheSilk(time, silkSlack), light, {
    silkSlack,
    hemFlutter: roomTone(time, 3, 0.16),
    stepLight,
    resetMix: returnToOpening(time),
  });
}
