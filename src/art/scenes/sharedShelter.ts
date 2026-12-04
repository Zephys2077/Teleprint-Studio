import { clamp, hash, TAU, type Scene } from "../grid";
import { FigurePress } from "./figurePress";
import { easeBetween } from "./gesture";
import { bendJoint } from "./limbPose";

function rainAtDusk(p: FigurePress, slant: number) {
  const { left, top, right, bottom } = p.bounds();
  const { time, seed } = p.scene;
  const lampX = Math.min(right - 24, 824);
  p.polygon(
    [
      [left, 233],
      [272, 176],
      [312, 187],
      [310, 383],
      [left, 398],
    ],
    p.ink(0, 0.24),
    "wood",
    0.35,
  );
  p.stroke(
    [
      [left, 226],
      [267, 170],
      [304, 182],
    ],
    p.ink(0, 0.47),
  );
  for (let x = left + 23; x < 285; x += 80) {
    p.polygon(
      [
        [x, 247],
        [x + 39, 240],
        [x + 39, 288],
        [x, 296],
      ],
      p.ink(0, 0.32),
      "glaze",
    );
    p.stroke(
      [
        [x + 19, 245],
        [x + 19, 289],
      ],
      p.ink(0, 0.49),
    );
  }
  p.stroke(
    [
      [left, 427],
      [142, 408],
      [348, 404],
      [579, 412],
      [right, 376],
    ],
    p.ink(0, 0.55),
  );
  p.stroke(
    [
      [lampX, 143],
      [lampX, 397],
    ],
    p.ink(1, 0.62),
  );
  p.polygon(
    [
      [lampX - 21, 106],
      [lampX, 89],
      [lampX + 22, 105],
      [lampX + 19, 111],
      [lampX - 20, 111],
    ],
    p.ink(3, 0.83),
    "glaze",
  );
  p.polygon(
    [
      [lampX - 15, 115],
      [lampX + 16, 115],
      [lampX + 10, 146],
      [lampX - 8, 146],
    ],
    p.ink(4, 1.13),
    "glaze",
  );
  p.stroke(
    [
      [lampX, 113],
      [lampX, 148],
    ],
    p.ink(3, 0.75),
  );
  p.stroke(
    [
      [lampX - 9, 149],
      [lampX + 12, 149],
    ],
    p.ink(3, 0.96),
  );
  const groundHeight = Math.max(1, bottom - 398);
  const waterMarks = Math.ceil(((right - left) * groundHeight) / 2800);
  for (let i = 0; i < waterMarks; i++) {
    const x = left + hash(i, 13, seed) * (right - left);
    const y = 399 + hash(i, 2, seed) * groundHeight;
    const surface = 0.5 + 0.5 * Math.sin((time * TAU) / 4 + i);
    const distance = Math.abs(x - lampX);
    const lit = clamp(1 - distance / (16 + 0.25 * (y - 398)));
    const ink = p.blend(0, 4, lit, 0.19 + 0.21 * surface + lit * 0.25);
    p.stroke(
      [
        [x, y],
        [x + 5 + surface * 19, y],
      ],
      ink,
    );
  }
  const area = (right - left) * (449 - top);
  const length = 449 - top + 40;
  for (let i = 0; i < Math.min(600, Math.ceil(area / 2200)); i++) {
    const y =
      top - 20 + ((hash(i, 24, seed) * length + time * (length / 2)) % length);
    const baseline =
      left - 40 + hash(i, 41, seed) * (right - left + length * slant + 80);
    const x = baseline - (y - top) * slant;
    const distance = Math.hypot(x - lampX, (y - 132) * 0.7);
    const glow = clamp(1 - distance / 118);
    const drop = 5 + hash(i, 17, seed) * 7;
    p.stroke(
      [
        [x, y],
        [x - slant * drop, y + drop],
      ],
      p.blend(0, 4, glow * 0.72, 0.19 + 0.47 * glow),
    );
  }
}

function walkFromBehind(leg: FigurePress, side: number, phase: number) {
  const stride = side * Math.sin(phase);
  const swing = Math.max(0, stride);
  const kneeX = side * (2 + 3 * swing);
  const kneeY = 40 - 5 * swing;
  const heelX = side * (2 - 4 * swing);
  const heelY = 84 - 15 * swing + 2 * Math.max(0, -stride);
  const trouser = leg.ink(1, 0.73 + 0.09 * stride);
  leg.polygon(
    [
      [-12, -5],
      [12, -5],
      [kneeX + 9, kneeY - 5],
      [kneeX + 8, kneeY + 8],
      [heelX + 6, heelY],
      [heelX - 7, heelY],
      [kneeX - 7, kneeY + 8],
      [kneeX - 9, kneeY],
    ],
    trouser,
    "cloth",
  );
  leg.stroke(
    [
      [kneeX - 6, kneeY],
      [kneeX + 2, kneeY + 2],
      [kneeX + 5, kneeY + 5],
    ],
    leg.ink(0, 0.8),
  );
  const boot = leg.pose(heelX, heelY, side * (0.075 + 0.07 * swing));
  boot.path(
    "M -7 -5 Q 0 -7 7 -4 L 8 1 Q 13 5 12 9 Q 5 12 -8 10 L -9 5 Z",
    leg.blend(0, 3, 0.35),
    "glaze",
  );
  boot.trace("M -8 8 Q 0 11 10 8", leg.ink(3, 0.89));
}

function holdTheUmbrella(p: FigurePress, handX: number) {
  const shoulderX = 462,
    shoulderY = 237,
    wristY = 254;
  const elbow = bendJoint(shoulderX, shoulderY, handX, wristY, 43, 41, 1);
  const sleeve = p.pose(shoulderX, shoulderY, elbow.angle);
  sleeve.path(
    "M -10 -9 Q 2 -16 12 -11 L 45 -8 L 46 7 L 15 12 Q 2 12 -9 8 Z",
    p.ink(0, 1.16),
  );
  const forearm = p.pose(elbow.x, elbow.y, elbow.nextAngle);
  forearm.path(
    "M -6 -7 Q 0 -10 10 -8 L 40 -6 L 40 6 L 8 9 Q 0 10 -5 7 Z",
    p.ink(1, 0.94),
  );
  forearm.trace("M 34 -6 L 34 6", p.ink(0, 0.91));
  const hand = p.pose(handX, wristY);
  hand.path(
    "M -5 3 Q -8 -1 -5 -7 L -3 -12 Q -1 -14 1 -11 L 0 -7 L 5 -9 Q 9 -8 8 -4 L 6 3 L 2 6 Z",
    p.blend(3, 4, 0.44),
    "skin",
  );
  hand.trace("M 0 -5 L 5 -6", p.ink(1, 0.83));
}

function drawWalkers(p: FigurePress, step: number, wet: number, handX: number) {
  for (const side of [-1, 1]) {
    walkFromBehind(p.pose(415 + 17 * side, 350), side, step);
    walkFromBehind(
      p.pose(589 + 14 * side, 376, 0, 0, 0, 0.77),
      side,
      step + 0.55,
    );
  }
  p.path(
    "M 410 204 Q 416 182 432 178 Q 452 174 463 190 L 472 212 L 460 228 L 422 230 L 407 215 Z",
    p.blend(0, 3, 0.7),
    "skin",
  );
  p.path(
    "M 407 200 Q 406 177 428 169 Q 450 162 464 179 L 471 196 Q 448 188 419 205 Z",
    p.ink(1, 1.07),
    "linen",
  );
  p.trace("M 415 191 Q 438 177 461 185", p.ink(3, 0.93));
  p.path(
    "M 408 198 Q 424 197 439 194 Q 438 202 435 207 L 432 207 Q 428 215 420 217 L 409 214 Z",
    p.ink(0, 0.69),
    "fur",
  );
  p.path(
    "M 438 202 Q 441 199 443 202 L 441 207 L 438 210 Q 435 209 435 206 Z",
    p.blend(1, 3, 0.68),
    "skin",
  );
  p.path(
    "M 454 197 Q 462 198 463 203 L 469 207 L 470 210 L 465 211 Q 463 219 456 222 L 445 219 Z",
    p.blend(3, 4, 0.32),
    "skin",
  );
  p.trace("M 455 204 Q 459 203 462 205", p.ink(0, 0.6));
  p.path(
    "M 401 224 Q 427 211 449 213 L 470 220 Q 482 228 477 251 L 469 280 L 463 369 Q 422 383 364 361 L 375 306 L 352 324 L 338 310 L 369 249 Q 380 232 401 224 Z",
    p.ink(0, 1.17),
    "cloth",
  );
  p.path(
    "M 402 225 Q 426 237 450 222 Q 441 240 417 248 Z",
    p.blend(1, 3, 0.46),
    "linen",
  );
  p.path(
    "M 400 231 Q 377 247 358 292 L 342 311 L 356 319 L 380 280 Z",
    p.ink(0, 0.98 - 0.5 * wet),
    "cloth",
  );
  p.trace(
    "M 420 247 Q 409 287 407 346 M 378 355 Q 418 367 459 360",
    p.ink(1, 0.87),
  );
  holdTheUmbrella(p, handX);
  p.oval(346, 316, 7, 11, p.blend(1, 3, 0.6), "skin");
  p.path(
    "M 570 282 Q 559 260 575 247 Q 588 236 601 242 Q 617 247 616 264 L 616 278 L 603 286 Z",
    p.blend(0, 3, 0.72),
    "skin",
  );
  p.path(
    "M 558 261 Q 566 240 581 234 Q 601 228 614 241 L 622 259 L 629 264 Q 598 266 571 268 L 548 270 Q 548 266 558 261 Z",
    p.blend(3, 4, 0.48),
    "linen",
  );
  p.path(
    "M 597 265 Q 607 264 616 261 L 615 279 Q 607 286 596 286 L 590 281 Q 598 278 597 265 Z",
    p.ink(0, 0.74),
    "fur",
  );
  p.path(
    "M 572 267 L 586 267 Q 589 279 584 283 L 578 285 L 570 280 L 570 277 L 565 277 L 565 274 Z",
    p.blend(3, 4, 0.45),
    "skin",
  );
  p.trace("M 571 270 L 578 269", p.ink(0, 0.54));
  p.path(
    "M 574 279 Q 599 273 612 284 Q 627 294 632 315 L 648 343 L 635 353 L 620 334 L 629 385 Q 598 395 550 383 L 557 332 L 540 350 L 531 340 L 552 297 Z",
    p.ink(3, 1.07),
    "cloth",
  );
  p.path(
    "M 566 290 Q 582 300 602 296 L 601 305 Q 583 310 566 299 Z",
    p.blend(2, 3, 0.42),
    "linen",
  );
  p.trace(
    "M 575 289 L 622 360 M 558 378 Q 593 388 623 381",
    p.blend(3, 4, 0.55),
  );
  p.path(
    "M 531 339 L 539 345 Q 536 352 532 353 Q 529 354 527 350 L 528 344 Z",
    p.blend(3, 4, 0.36),
    "skin",
  );
  p.path("M 613 339 L 650 337 L 653 368 L 615 372 Z", p.ink(2, 0.71), "wood");
  p.trace("M 613 340 L 632 350 L 650 339 M 619 369 L 649 366", p.ink(3, 1.1));
  p.fleck(633, 350, "+", p.ink(4, 1.13));
}

function sewCanopy(u: FigurePress) {
  u.trace("M 531 250 L 564 83", u.ink(4, 0.95));
  u.path(
    "M 329 164 Q 400 93 510 82 Q 549 78 566 80 Q 665 102 749 206 Q 717 185 683 192 Q 655 165 610 177 Q 577 150 531 163 Q 500 143 457 155 Q 429 142 393 152 Q 361 147 329 164 Z",
    u.ink(2, 0.99),
    "linen",
  );
  u.path(
    "M 330 162 Q 430 82 561 80 Q 497 96 456 154 Q 426 140 394 152 Q 358 146 330 162 Z",
    u.ink(2, 0.76),
    "cloth",
  );
  u.path(
    "M 457 154 Q 493 100 561 81 Q 538 114 531 163 Q 501 143 457 154 Z",
    u.blend(2, 4, 0.18),
    "linen",
  );
  u.path(
    "M 532 162 Q 540 111 563 81 Q 603 121 610 177 Q 572 150 532 162 Z",
    u.blend(2, 4, 0.31),
    "linen",
  );
  u.path(
    "M 684 191 Q 641 119 574 84 Q 694 114 748 205 Q 717 185 684 191 Z",
    u.ink(2, 0.79),
    "cloth",
  );
  u.trace(
    "M 329 164 Q 444 69 565 81 Q 635 92 685 135 M 563 82 L 565 71",
    u.blend(2, 4, 0.45),
  );
}

function shelterSatchel(p: FigurePress, slant: number, step: number) {
  const { time, value } = p.scene;
  const phase = time % 20;
  const tilt =
    easeBetween(6.8, 9.5, phase) * (1 - easeBetween(15, 18.7, phase));
  const angle = ((-29 + (32 + value.tilt * 0.5) * tilt) * Math.PI) / 180;
  const reach = (tilt - 1) * 48;
  const umbrella = p.pose(reach, 0, angle, 531, 250);
  drawWalkers(p, step, tilt, 531 + reach);
  sewCanopy(umbrella);
  const [x, y] = p.local(...umbrella.point(749, 205));
  for (let i = 0; i < 4; i++) {
    const t = (time * 1.25 + i / 4) % 1;
    const fall = t * t * 208;
    const xx = x - fall * slant;
    const yy = y + fall;
    if (yy < 331 || yy > 373 || xx > 655 || xx < 610)
      p.fleck(xx, yy, t > 0.6 ? "|" : "'", p.ink(1, 0.84));
  }
}

export function renderSharedShelter(s: Scene) {
  const p = FigurePress.frame(s, 533, 500, 510, 263);
  const step = (s.time * TAU) / 2.5;
  const slant = Math.tan((s.value.rainAngle * Math.PI) / 180) * 0.58;
  rainAtDusk(p, slant);
  shelterSatchel(
    p.pose(3 * Math.sin(step), -2 * Math.cos(step * 2)),
    slant,
    step,
  );
}
