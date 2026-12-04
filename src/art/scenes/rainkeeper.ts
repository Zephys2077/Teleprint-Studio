import { TAU, light, type Scene } from "../grid";
import { portraitInks } from "../fourthPortraits";
import { gardenMargins, gardenFloor } from "./portraitGarden";
import { rainkeeperPlate as plate } from "../plates/rainkeeperPlate";
import { between, ease, PortraitPaper, type InkPath } from "./portraitPaper";

const leaf: InkPath[] = [
  ["M 0 0 Q -10 -24 -46 -29 Q -44 -3 -8 3 Z", 0x80af86, 0xd3d797, 3],
  ["M -3 0 Q -23 -13 -36 -20", 0, 0x487e70, 3],
];

export function braidSilver(p: PortraitPaper) {
  const breath = Math.sin((TAU * p.t) / 5);
  p.paint(plate.robes, {
    pivotX: 247,
    pivotY: 554,
    scaleY: 1 + 0.004 * breath,
  });
  p.paint(plate.arm);
  p.paint(plate.profile);
  p.paint(plate.braid, { pivotX: 227, pivotY: 214, degrees: 0.7 * breath });
}

export function flaskTilt(time: number) {
  return -54 + 80 * between(time, 3.8, 7.4, 13.8, 16.9);
}

export function tipFlask(p: PortraitPaper, drift: number, spread: number) {
  const t = p.t;
  p.paint(plate.bottle, { pivotX: 543, pivotY: 238, degrees: flaskTilt(t) });
  p.paint(plate.fingers);
  const grow = ease(5.5, 8, t) * (1 - ease(14, 17, t));
  if (grow < 0.009) return;
  const release = ease(6.2, 9.4, t),
    wobble = Math.sin((t * TAU) / 5);
  const x = 600 + (76 + 77 * drift) * release + 6 * wobble,
    y = 229 - 65 * release + 6 * Math.cos((t * TAU) / 5);
  p.paint(plate.cloud, {
    x: x - 717,
    y: y - 174,
    pivotX: 717,
    pivotY: 174,
    scaleX: 0.035 + 0.94 * grow,
    scaleY: 0.035 + 0.91 * grow,
  });
  const shower = between(t, 7.45, 9.05, 13.9, 15.7);
  const span = 31 + 67 * spread;
  for (let i = 0; i < 37; i++) {
    const u = (((t * 0.94 + i * 0.381966) % 1) + 1) % 1;
    const xx = x + span * Math.sin(i * 12.13) - 17 * u,
      y0 = y + 29 + u * (389 - y - 27);
    const tint = light(
      p.scene.colors[i % 6 === 0 ? 4 : 2],
      shower * (0.62 + 0.37 * Math.sin(u * Math.PI)),
    );
    if (shower > 0.015)
      p.line(xx, y0, xx - 4, y0 + 6 + 4 * spread, 1.65 + (i % 3) * 0.5, tint);
  }
}

export function liftSeedling(p: PortraitPaper) {
  const t = p.t,
    drink = ease(9.55, 11.03, t) * (1 - ease(17.8, 20, t));
  const breeze = Math.sin((t * TAU) / 5) * 2.7;
  const x = 739 - 18 * drink + breeze,
    y = 359 - 29 * drink;
  const stem = p.ink(0xabc899),
    green = p.ink(0x749d78);
  p.line(714, 408, 720, 379, 3.2, green);
  p.line(720, 379, x, y, 3.1, stem);
  p.paint(leaf, {
    x,
    y,
    pivotX: 0,
    pivotY: 0,
    degrees: -124 + 104 * drink + breeze,
    scaleX: 0.95,
    scaleY: 0.88,
  });
  p.paint(leaf, {
    x: 720,
    y: 379,
    degrees: -16 + 9 * drink,
    scaleX: 0.55,
    scaleY: 0.55,
  });
  const ripple = (t * 1.13) % 1;
  const strength = between(t, 7.6, 9, 14, 16) * (1 - ripple);
  if (strength > 0.05) {
    p.line(
      762 - ripple * 24,
      408,
      765 + ripple * 24,
      407,
      1.6,
      light(p.scene.colors[4], strength),
    );
  }
}

export function renderRainkeeper(s: Scene) {
  const p = new PortraitPaper(s, portraitInks.rainkeeper);
  p.night(1, 0);
  p.horizon(0x293b3c, 0x243839);
  p.paint(plate.garden);
  gardenMargins(p, true);
  braidSilver(p);
  p.paint(plate.trough);
  p.paint(plate.herbs, {
    pivotX: 698,
    pivotY: 555,
    degrees: 1.1 * Math.sin((TAU * p.t) / 5),
  });
  liftSeedling(p);
  tipFlask(p, s.value.cloudDrift / 100, s.value.showerWidth / 100);
  p.hems();
  gardenFloor(p, true);
  p.finish();
}
