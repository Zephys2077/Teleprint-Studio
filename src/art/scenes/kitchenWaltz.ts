import { clamp, hash, type Scene } from "../grid";
import { easeBetween } from "./gesture";
import { FigurePress } from "./figurePress";

function kitchenLight(p: FigurePress) {
  const { left, top, right, bottom } = p.bounds();
  const w = right - left;
  const timber = p.blend(1, 3, 0.41, 0.71),
    tile = p.blend(0, 3, 0.32, 0.85);
  const shade = p.blend(0, 1, 0.73),
    linen = p.blend(1, 4, 0.42);
  const horizon = 378;
  const windowX = Math.max(left - 8, Math.min(80, 312 - w * 0.29));
  const window = p.pose(windowX, 0, 0, 0, 0, 0.95, 1);
  window.polygon(
    [
      [0, 28],
      [235, 28],
      [235, 278],
      [0, 278],
    ],
    p.ink(0, 1.3),
    "glaze",
    0.38,
  );
  for (let n = 0; n < 42; n++) {
    const x = 8 + hash(n, 2, p.scene.seed) * 214,
      y = 64 + hash(n, 3, p.scene.seed) * 152;
    window.fleck(x, y, n % 4 === 0 ? "v" : ".", p.blend(0, 3, 0.32));
  }
  for (const x of [0, 111, 231])
    window.stroke(
      [
        [x, 26],
        [x, 279],
      ],
      linen,
    );
  for (const y of [29, 146, 279])
    window.stroke(
      [
        [0, y],
        [232, y],
      ],
      linen,
    );
  window.path(
    "M -14 17 L 250 17 Q 235 78 207 117 Q 202 162 219 213 L 203 217 Q 189 163 194 117 Q 211 79 213 40 L 34 40 Q 38 81 61 115 Q 46 171 59 220 L 44 227 Q 28 166 40 119 Q 7 76 -14 17 Z",
    timber,
    "linen",
  );
  window.stroke(
    [
      [-8, 290],
      [238, 290],
    ],
    p.ink(3, 0.84),
  );

  const stoveX = Math.min(
    right - 85,
    Math.max(653, right - Math.min(w * 0.32, 302)),
  );
  const stove = p.pose(stoveX, 0);
  for (let x = 0; x < Math.min(345, right - stoveX + 40); x += 45)
    stove.stroke(
      [
        [x, 136],
        [x, 297],
      ],
      tile,
    );
  for (const y of [139, 180, 220, 261, 295])
    stove.stroke(
      [
        [0, y],
        [Math.min(345, right - stoveX), y],
      ],
      tile,
    );
  stove.polygon(
    [
      [-10, 301],
      [230, 301],
      [225, 378],
      [-6, 378],
    ],
    shade,
    "glaze",
  );
  stove.stroke(
    [
      [-13, 297],
      [230, 297],
    ],
    linen,
  );
  stove.stroke(
    [
      [5, 329],
      [101, 329],
      [101, 365],
      [5, 365],
      [5, 329],
    ],
    timber,
  );
  for (const x of [13, 44, 76, 107]) stove.oval(x, 312, 5, 4, p.ink(3, 0.94));
  stove.path(
    "M 11 269 L 53 269 Q 52 289 44 295 L 23 295 Q 14 292 11 269 Z",
    p.blend(1, 4, 0.43),
    "glaze",
  );
  stove.stroke(
    [
      [8, 268],
      [57, 268],
      [67, 262],
    ],
    p.ink(3),
  );
  for (let wisp = 0; wisp < 2; wisp++) {
    const phase = (p.scene.time * Math.PI) / 3 + wisp * 1.42;
    for (let n = 0; n < 13; n++) {
      const u = n / 13;
      const x =
        28 + 11 * wisp + (3 + 8 * u) * Math.sin(phase * 2 - u * 5.1 + wisp);
      stove.fleck(
        x,
        260 - u * (42 + 5 * Math.sin(phase)),
        n % 3 === 0 ? "'" : ".",
        p.blend(1, 4, 0.42, 0.83 - 0.3 * u),
      );
    }
  }
  stove.path(
    "M 133 318 L 171 318 L 176 368 Q 163 376 137 369 Z",
    linen,
    "linen",
  );
  stove.stroke(
    [
      [140, 358],
      [171, 359],
    ],
    p.ink(2),
  );
  stove.stroke(
    [
      [18, 121],
      [166, 121],
    ],
    timber,
  );
  for (const x of [31, 81, 131]) {
    stove.polygon(
      [
        [x - 8, 100],
        [x + 11, 100],
        [x + 7, 118],
        [x - 4, 118],
      ],
      p.ink(3, 0.7),
      "glaze",
    );
    stove.fleck(x + 14, 107, "o", linen);
  }
  if (top < 4) {
    for (let y = Math.floor(top / 48) * 48; y < 12; y += 48)
      p.stroke(
        [
          [left, y],
          [right, y],
        ],
        tile,
      );
    p.stroke(
      [
        [left, 4],
        [right, 4],
      ],
      timber,
    );
    const x = left + (right - left) * 0.72;
    p.stroke(
      [
        [x, top],
        [x, top + 44],
      ],
      timber,
    );
    p.polygon(
      [
        [x - 14, top + 51],
        [x - 5, top + 41],
        [x + 5, top + 41],
        [x + 14, top + 51],
      ],
      p.ink(3, 0.8),
      "glaze",
    );
  }
  p.stroke(
    [
      [left, horizon],
      [right, horizon],
    ],
    timber,
  );
  const depth = bottom - horizon;
  for (
    let x = Math.floor(((left - 520) * 0.4) / 45) * 45 - 500;
    x < right + 550;
    x += 88
  ) {
    p.stroke(
      [
        [505 + (x - 505) * 0.3, horizon],
        [505 + (x - 505) * (0.3 + depth / 225), bottom],
      ],
      tile,
    );
  }
  for (let y = 391; y < bottom; y += Math.max(12, (y - horizon) * 0.32))
    p.stroke(
      [
        [left, y],
        [right, y],
      ],
      tile,
    );
  const chair = p.pose(Math.max(left + 8, Math.min(124, 320 - w * 0.2)), 0);
  chair.trace(
    "M 13 420 Q 14 360 0 325 C -22 273 85 273 80 322 L 72 417",
    timber,
  );
  chair.trace(
    "M 20 347 Q -2 302 37 303 Q 76 306 48 348 Q 33 365 40 397",
    linen,
  );
  chair.oval(46, 411, 49, 9, timber, "wood");
  chair.stroke(
    [
      [8, 417],
      [-7, 488],
    ],
    timber,
  );
  chair.stroke(
    [
      [77, 417],
      [94, 481],
    ],
    timber,
  );
}

function leadPartner(p: FigurePress) {
  const coat = p.blend(0, 4, 0.37),
    skin = p.blend(3, 4, 0.43),
    dark = p.ink(1, 0.82),
    shoe = p.ink(3, 0.92);
  p.path(
    "M 404 288 L 480 283 Q 496 330 474 385 L 485 460 L 462 466 L 435 375 L 428 337 Q 429 388 403 423 L 371 471 L 347 463 L 378 395 L 391 336 Z",
    dark,
  );
  p.path(
    "M 346 456 L 371 464 L 369 480 Q 341 490 320 484 Q 320 479 346 456 Z M 463 459 L 481 454 Q 488 465 513 468 Q 520 479 496 480 L 464 473 Z",
    shoe,
    "glaze",
  );
  p.path(
    "M 425 127 Q 417 116 419 99 Q 419 70 451 66 Q 483 66 492 87 L 489 103 L 496 115 L 487 119 Q 488 139 471 145 L 469 165 L 439 164 L 441 142 Z",
    skin,
    "skin",
  );
  p.path(
    "M 418 110 C 399 77 423 51 453 56 Q 485 55 494 83 L 477 84 Q 472 78 465 78 Q 452 93 430 92 L 432 117 Z",
    dark,
    "fur",
  );
  p.path(
    "M 422 104 Q 433 101 439 111 Q 442 126 454 135 L 469 137 L 468 145 Q 449 147 440 139 Q 427 125 422 104 Z",
    p.blend(1, 3, 0.67),
    "skin",
  );
  p.path(
    "M 452 95 Q 462 84 478 85 L 488 91 Q 472 90 462 98 Z",
    p.blend(3, 4, 0.7),
    "skin",
  );
  p.path("M 466 96 Q 478 90 488 95 L 485 99 Q 477 96 467 100 Z", dark, "fur");
  p.stroke(
    [
      [475, 102],
      [482, 103],
      [486, 101],
    ],
    p.ink(0),
  );
  p.trace(
    "M 455 91 Q 448 88 447 98 Q 447 108 455 109 M 481 110 L 489 114 M 488 124 L 480 125",
    p.ink(1),
  );
  p.path(
    "M 462 111 Q 471 105 484 106 Q 481 116 467 120 Z",
    p.blend(3, 4, 0.68),
    "skin",
  );
  p.trace("M 428 119 Q 429 136 445 144", p.blend(2, 3, 0.69));
  p.path(
    "M 438 150 Q 453 164 471 150 Q 504 161 514 191 L 492 236 L 481 295 L 397 295 Q 387 233 397 181 Q 411 159 438 150 Z",
    coat,
  );
  p.path("M 438 150 L 453 170 L 464 161 L 460 203 Z", p.ink(4), "linen");
  p.path(
    "M 401 182 Q 381 194 365 239 Q 348 257 364 270 Q 395 288 430 274 L 430 258 Q 400 259 392 251 L 420 211 Z",
    coat,
  );
  p.trace(
    "M 406 183 Q 419 189 423 201 M 433 186 L 437 220 M 437 279 Q 460 275 479 282",
    p.blend(0, 3, 0.53),
  );
  for (const y of [207, 224, 242]) p.fleck(455, y, "o", p.ink(4, 0.84));
  p.trace(
    "M 421 294 Q 427 338 402 402 M 455 306 Q 466 345 459 375",
    p.blend(1, 3, 0.31),
  );
}

function turnAtHeel(p: FigurePress, turn: number, trailingHem: number) {
  const dress = p.ink(2),
    apron = p.blend(3, 4, 0.39),
    skin = p.blend(3, 4, 0.38);
  const upper = p.pose(0, 0, turn, 582, 472);
  // The skirt remains attached at the waist while its lower edge swings past the apron.
  const skirt = upper.pose(0, 0, trailingHem, 538, 245);
  upper.path(
    "M 558 393 L 583 398 L 596 461 L 578 471 Z M 606 378 L 629 377 L 655 436 L 649 449 Z",
    skin,
    "skin",
  );
  upper.path(
    "M 575 464 L 590 454 Q 605 453 619 470 L 610 477 L 581 479 Z M 645 443 L 655 429 Q 675 438 683 449 Q 678 459 655 452 Z",
    p.ink(3),
    "glaze",
  );
  upper.path(
    "M 535 154 Q 557 151 574 165 Q 593 187 587 218 L 572 254 L 517 267 L 518 246 Q 499 218 508 187 Q 517 163 535 154 Z",
    dress,
  );
  skirt.path(
    "M 518 238 Q 545 249 571 237 Q 599 278 615 323 Q 632 360 685 401 Q 626 440 533 442 Q 487 440 452 423 Q 507 356 512 290 Z",
    dress,
  );
  skirt.path(
    "M 520 241 Q 545 248 568 237 Q 583 288 605 318 L 629 376 Q 596 404 537 399 Q 545 358 540 321 Z",
    apron,
    "linen",
  );
  skirt.trace(
    "M 541 262 Q 565 320 558 383 M 555 261 Q 590 313 605 369",
    p.ink(1),
  );
  skirt.trace("M 453 422 Q 529 456 610 427 L 678 401", p.ink(3, 1.18));
  upper.path(
    "M 534 146 Q 521 147 517 135 L 509 130 L 514 123 Q 509 96 534 87 Q 558 79 570 103 Q 579 125 558 148 L 560 164 L 534 171 Z",
    skin,
    "skin",
  );
  upper.path(
    "M 513 116 Q 504 92 530 82 Q 559 71 573 99 Q 591 91 601 105 Q 614 125 592 135 Q 577 139 567 129 Q 563 108 548 108 Q 531 111 525 101 Z",
    p.ink(1),
    "fur",
  );
  upper.path(
    "M 540 144 Q 558 137 562 118 L 569 118 Q 572 137 557 149 L 555 158 L 541 159 Z",
    p.blend(1, 3, 0.68),
    "skin",
  );
  upper.path(
    "M 521 129 Q 529 120 543 120 Q 542 129 528 133 Z",
    p.blend(3, 4, 0.69),
    "skin",
  );
  upper.trace("M 516 121 Q 521 125 528 121", p.ink(0));
  upper.trace(
    "M 520 117 L 527 116 M 517 135 L 526 136 M 551 124 Q 555 117 559 121",
    p.ink(1),
  );
  upper.fleck(559, 132, "o", p.ink(4));
  upper.path(
    "M 525 162 L 533 157 Q 546 186 559 196 L 580 191 L 572 242 Q 543 250 518 240 L 531 216 L 538 199 Z",
    apron,
    "linen",
  );
  upper.path(
    "M 553 176 Q 568 167 578 178 L 600 195 Q 610 199 612 205 Q 611 214 602 216 Q 595 217 588 211 L 557 195 Z",
    dress,
  );
  upper.path(
    "M 599 202 Q 610 185 619 161 L 627 163 Q 624 185 613 207 Q 610 217 602 215 Q 596 213 599 202 Z",
    skin,
    "skin",
  );
  upper.path(
    "M 619 166 L 617 156 Q 616 152 619 152 L 623 156 L 628 150 Q 632 148 633 152 Q 635 157 629 162 L 626 168 Z",
    skin,
    "skin",
  );
  skirt.trace(
    "M 556 280 Q 574 286 587 278 L 592 295 Q 582 311 563 303 Z",
    p.blend(1, 3, 0.54),
  );
}

export function renderKitchenWaltz(s: Scene) {
  const p = FigurePress.frame(s, 475, 525, 506, 262);
  kitchenLight(p);
  const t = ((s.time % 6) + 6) % 6;
  const turning = (u: number) =>
    easeBetween(0.65, 2.3, u) - easeBetween(3.3, 5.5, u);
  const strength = 0.038 + 0.098 * clamp(s.value.turnAngle / 100);
  const breath = Math.sin((t * Math.PI * 2) / 3);
  const turn = -strength * turning(t) + 0.0035 * breath;
  const hem =
    (turning(t) - turning(Math.max(0, t - 0.48))) *
    (0.07 + (0.24 * s.value.apronSwing) / 100);
  const partner = p.pose(0, 0, turn * 0.44 - 0.0058 * breath, 362, 473);
  leadPartner(partner);
  const follower = p.pose(0, 0, turn, 582, 472);
  const [hx, hy] = partner.local(...follower.point(625, 158));
  const [bx, by] = partner.local(...follower.point(537, 216));
  // His far sleeve passes behind her shoulder. Both wrists follow their partner
  // through the turn while their elbows keep a soft bend.
  partner.polygon(
    [
      [499, 174],
      [544, 151],
      [554, 145],
      [hx - 4, hy - 3],
      [hx + 1, hy + 5],
      [552, 162],
      [508, 193],
    ],
    p.blend(0, 4, 0.43),
  );
  partner.polygon(
    [
      [416, 257],
      [434, 253],
      [bx - 12, by - 6],
      [bx + 2, by - 1],
      [bx, by + 8],
      [439, 274],
      [417, 274],
    ],
    p.blend(0, 4, 0.39),
  );
  partner.oval(bx, by, 12, 6, p.blend(3, 4, 0.45), "skin");
  turnAtHeel(p, turn, hem);
  const [shoulderX, shoulderY] = follower.local(...partner.point(437, 162));
  follower.path(
    "M 517 174 Q 522 192 507 205 Q 496 210 485 201 L 471 185 L 481 175 L 495 183 Q 505 179 517 174 Z",
    p.ink(2),
  );
  follower.polygon(
    [
      [480, 176],
      [471, 188],
      [shoulderX + 9, shoulderY + 10],
      [shoulderX + 2, shoulderY + 4],
      [shoulderX + 7, shoulderY - 2],
      [shoulderX + 16, shoulderY + 2],
    ],
    p.blend(3, 4, 0.42),
    "skin",
  );
  const restingHand = follower.pose(shoulderX, shoulderY);
  restingHand.path(
    "M 13 0 Q 4 -7 -4 -5 L -15 -1 Q -18 1 -15 3 L -6 2 L -12 5 Q -13 8 -9 8 L 1 5 Q 7 8 13 7 Z",
    p.blend(3, 4, 0.51),
    "skin",
  );
  const clasp = partner.pose(hx, hy);
  clasp.path(
    "M -9 1 Q -7 -5 -3 -6 L 2 -11 Q 5 -12 6 -8 L 3 -4 L 9 -7 Q 14 -8 13 -3 L 8 2 Q 5 7 -1 9 L -6 7 Z",
    p.blend(3, 4, 0.49),
    "skin",
  );
}
