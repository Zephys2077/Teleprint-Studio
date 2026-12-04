import { clamp, hash, light, mark, mix, rgb, type Scene } from "../grid";

interface Ribbon {
  hem: number;
  height: number;
  ray: number;
  crest: number;
  opacity: number;
  screen: number;
}

function folds(s: Scene, u: number, layer: number) {
  const t = s.time,
    scale = (s.value.horizon / 100 + 0.069) / 0.609;
  const fold = s.value.fold / 55;
  const turn =
    0.53 + 0.21 * Math.sin(t * 0.19 - 0.48) + 0.05 * Math.sin(t * 0.37);
  const corner = Math.tanh((turn - u + layer * 0.06) * (13 + 7 * fold));
  const arch = Math.cos((u - 0.17) * 6.7 + 0.64 * Math.sin(t * 0.22));
  const pleat = Math.exp(-(((u - turn) / (0.06 + 0.014 * layer)) ** 2));
  const crimp = Math.sin(15 * u - t * 0.3 + 0.72 * Math.sin(8.6 * u));
  if (layer === 0)
    return (
      scale *
      (0.232 +
        fold * (0.047 * corner - 0.056 * arch + 0.012 * crimp + 0.029 * pleat))
    );
  if (layer === 1)
    return (
      scale *
      (0.355 +
        fold * (0.077 * corner + 0.026 * arch - 0.013 * crimp + 0.034 * pleat))
    );
  return (
    scale *
    (0.44 + 0.031 * Math.sin(u * 7.5 - t * 0.15) + 0.019 * Math.cos(14 * u))
  );
}

function makeRibbon(
  s: Scene,
  u: number,
  layer: number,
  crossing: number,
): Ribbon {
  const t = s.time,
    phase = t * 0.29 + layer * 2.6;
  const broad = 0.5 + 0.5 * Math.sin(u * 13.0 + phase);
  const needles = 0.5 + 0.5 * Math.cos(u * 170 + 3 * Math.sin(u * 33 + phase));
  const plume =
    0.5 + 0.5 * Math.sin(u * 47 + 0.85 * Math.sin(u * 93 - phase) + phase);
  const ray = 0.33 + 0.25 * broad + 0.28 * plume + 0.14 * needles;
  const flare = Math.max(
    0,
    Math.cos(
      (u - 0.43 - 0.32 * Math.sin(t * 0.19 - 0.48)) * 8.7 +
        0.4 * Math.sin(t * 0.33),
    ),
  );
  const height =
    (((0.027 + 0.078 * broad + 0.048 * plume + 0.074 * flare ** 4) *
      s.value.height) /
      62) *
    (1 + s.sound * 0.15);
  const opacity =
    layer === 2
      ? 0.16 + 0.19 * broad
      : layer === 0
        ? 0.48 + 0.32 * plume
        : 0.74 + 0.26 * broad;
  const rear = layer === 0 ? Math.exp(-(((u - crossing) / 0.045) ** 2)) : 0;
  const pleat = layer === 1 ? Math.exp(-(((u - 0.53) / 0.083) ** 2)) : 0;
  const scale = (s.value.horizon / 100 + 0.069) / 0.609;
  return {
    hem:
      folds(s, u, layer) +
      scale * (layer === 0 ? 0.067 * rear : layer === 1 ? -0.025 * pleat : 0),
    height: layer === 2 ? height * 0.47 : height,
    ray: ray * opacity + (layer === 0 ? 0.85 * rear : 0),
    crest:
      flare ** 4 * (0.62 + plume * 0.38) * opacity +
      (layer === 0 ? 0.93 * rear : 0),
    opacity,
    screen: layer === 1 ? 0.83 * pleat : 0,
  };
}

export function curtainLight(s: Scene, v: number, ribbons: Ribbon[]) {
  let body = 0,
    rim = 0,
    tips = 0;
  for (const r of ribbons) {
    const above = r.hem - v;
    if (above < -0.102 || above > 2.55 * r.height) continue;
    const z = Math.max(0, above / r.height);
    const veil = above > 0 ? Math.exp(-2.5 * z * z) * r.ray : 0;
    const softEdge = Math.exp(-Math.abs(above) / 0.014);
    if (r.screen > 0.001) {
      const transmission =
        1 - r.screen * (above >= 0 ? Math.exp(-0.58 * z * z) : softEdge);
      body *= transmission;
      rim *= transmission;
      tips *= transmission;
    }
    body += 0.91 * veil + 0.17 * softEdge * r.opacity;
    rim +=
      Math.exp(-Math.abs(above) / 0.0043) * (0.37 + 0.59 * r.ray) * r.opacity;
    tips += above > 0 ? Math.exp(-((z - 0.7) ** 2) / 0.12) * r.crest * 0.94 : 0;
  }

  const base = s.colors[1],
    crest = s.colors[3],
    pale = s.colors[4];
  return rgb(
    (base >> 16) * body + (pale >> 16) * rim * 0.55 + (crest >> 16) * tips,
    ((base >> 8) & 255) * body +
      ((pale >> 8) & 255) * rim * 0.76 +
      ((crest >> 8) & 255) * tips,
    (base & 255) * body + (pale & 255) * rim * 0.84 + (crest & 255) * tips,
  );
}

function addLight(base: number, emission: number, gain = 1) {
  return rgb(
    (base >> 16) + (emission >> 16) * gain,
    ((base >> 8) & 255) + ((emission >> 8) & 255) * gain,
    (base & 255) + (emission & 255) * gain,
  );
}

export function waterReflection(
  s: Scene,
  u: number,
  v: number,
  row: {
    depth: number;
    icePhase: number;
    mirrored: number;
    water: number;
    floe: number;
  },
  sky: Uint32Array,
  sampleHeight: number,
) {
  const { depth, icePhase, mirrored, water, floe } = row;
  const amount = s.value.ripples / 55,
    t = s.time * 0.15;
  const bend =
    1.28 * Math.sin(u * 6.7 + depth * 7.5 + t) +
    0.76 * Math.sin(u * 17 - depth * 10 - t);
  const grain =
    0.16 * Math.sin(u * 48 + depth * 30) +
    0.075 * Math.cos(u * 87 - depth * 24 + t);
  const shoal = 2.0 * Math.sin(u * 7.7 + depth * 5 - t * 0.43);
  const band = Math.sin(
    icePhase +
      (bend + shoal * depth) * (1 + 0.7 * depth) * amount +
      grain * amount,
  );
  const brokenEdge =
    0.72 +
    0.28 *
      Math.tanh(2.7 * Math.cos(u * 9.8 + depth * 13 + 0.6 * Math.sin(u * 31)));
  const fractures = Math.sin(
    u * 14.3 + depth * 12 + 0.83 * Math.sin(u * 41 - depth * 7),
  );
  const ice =
    clamp((band - 0.36) / 0.46) * brokenEdge * clamp(0.96 + fractures * 0.31);
  const iceEdge = Math.exp(-((band - 0.48) ** 2) / 0.052) * 0.19;
  const flicker = Math.sin(v * (230 - 80 * depth) + bend * 2 - t * 4);
  const mirroredY = mirrored + (0.004 + 0.006 * depth) * flicker * amount;
  const sample = clamp(mirroredY * sampleHeight - 0.5, 0, sky.length - 1);
  const skyRow = Math.floor(sample);
  const reflected = mix(
    sky[skyRow],
    sky[Math.min(sky.length - 1, skyRow + 1)],
    sample - skyRow,
  );
  const base = mix(water, floe, clamp(ice * 0.86 + iceEdge));
  return addLight(
    base,
    reflected,
    (0.44 + 0.51 * Math.max(0, flicker)) * (1 - 0.72 * ice),
  );
}

function shorelineShelter(s: Scene, shore: number) {
  const { grid, colors, time } = s;
  const cx = grid.left + 0.738 * grid.cols * grid.dx;
  const sill = grid.top + shore * grid.rows * grid.dy;
  const wood = mix(colors[0], 0x2c2326, 0.67);
  const amber = mix(0xffbe60, colors[4], 0.2);
  grid.polygon(
    [
      [cx - 4.7, sill - 0.15],
      [cx - 4.7, sill - 1.9],
      [cx - 1.8, sill - 4.5],
      [cx + 3.2, sill - 4.3],
      [cx + 5.1, sill - 2],
      [cx + 5.1, sill - 0.15],
    ],
    (x, y, i, j) => {
      const roof = y < sill - 2.3;
      const pane =
        y > sill - 2 &&
        y < sill - 0.35 &&
        (Math.abs(x - cx + 0.9) < 0.77 || Math.abs(x - cx - 1.8) < 0.55);
      const pigment = pane
        ? light(amber, 0.88 + 0.09 * Math.sin(time * 2.6))
        : roof
          ? light(colors[2], 0.49)
          : wood;
      grid.cell(i, j, pane ? "#" : roof ? "_" : "i", pigment);
    },
  );
  const dusk = mix(colors[2], colors[4], 0.5);
  for (let k = 0; k < 22; k++) {
    const lift = (k / 22 + time * 0.12) % 1;
    const billow = Math.exp(-((lift - 0.38) ** 2) / 0.12);
    const x =
      cx + 2.2 + 5.2 * lift ** 1.4 + 0.8 * Math.sin(lift * 9 - time * 0.41);
    const y = sill - 4.1 - lift * 8.2;
    grid.point(x, y, lift > 0.5 ? "." : "'", light(dusk, 0.32 + 0.33 * billow));
  }
  for (let k = 0; k < 14; k++) {
    const z = k / 13;
    const y = sill + 1.1 + z * 6.7,
      x =
        cx +
        0.76 * Math.sin(z * 13 - time * 1.3) +
        0.58 * Math.cos(z * 9 + time * 0.64);
    if (Math.cos(10 * z - time * 0.8) > -0.42)
      grid.point(x, y, "-", light(amber, 0.48 * (1 - z)));
  }
}

export function renderAurora(s: Scene) {
  const { grid, colors, seed } = s;
  const width = Math.min(238, Math.ceil(grid.cols * 1.55)),
    height = Math.min(180, Math.ceil(grid.rows * 1.7));
  const pixels = new Uint8Array(width * height * 4);
  grid.atmosphere = { width, height, pixels };
  const shore = s.value.horizon / 100 + 0.069;
  const crossing = 0.53 + 0.32 * Math.sin(((s.time - 9) / 19) * Math.PI * 2);
  const lake = Array.from({ length: height }, (_, j) => {
    const v = (j + 0.5) / height;
    const depth = clamp((v - shore) / (1 - shore));
    const water = mix(0x09213a, colors[0], 0.13 + depth * 0.14);
    return {
      depth,
      water,
      floe: mix(water, colors[2], 0.7 + 0.28 * depth),
      mirrored: shore - (v - shore) * 0.97,
      icePhase: 14.6 * Math.log1p(depth * 5.1),
    };
  });
  const sky = new Uint32Array(Math.min(height, Math.ceil(shore * height) + 2));
  const skyTone = Uint32Array.from({ length: sky.length }, (_, j) =>
    mix(0x061332, 0x12345b, ((j + 0.5) / (height * shore)) ** 1.7),
  );
  const worldWidth = grid.cols * grid.dx,
    worldHeight = grid.rows * grid.dy;
  const foot = (u: number) =>
    0.985 -
    0.072 * Math.exp(-u * 6) -
    0.065 * u ** 5 +
    0.013 * Math.sin(7.3 * u) +
    0.008 * Math.cos(16.4 * u);
  const forest = [
    [0.071, 0.33, 0.41],
    [0.008, 0.43, 0.31],
    [0.136, 0.205, 0.46],
    [0.175, 0.117, 0.41],
    [0.963, 0.125, 0.43],
    [1.015, 0.22, 0.42],
  ].map(([u, h, spread], tree) => {
    const size = Math.min(41, worldHeight * h);
    return {
      x: grid.left + u * worldWidth,
      y: foot(u) * worldHeight + 1,
      size,
      spread,
      wind: 0.72 * Math.sin(s.time * 0.43 + tree * 0.41),
    };
  });
  const pine = mix(0x112837, colors[0], 0.19);
  const snow = mix(colors[2], colors[4], 0.39);
  for (let ix = 0; ix < width; ix++) {
    const u = (ix + 0.5) / width;
    const wx = grid.left + u * worldWidth;
    const nearTrees = forest.filter(
      (tree) => Math.abs(wx - tree.x) <= tree.size * tree.spread + 1,
    );
    const bank = foot(u);
    const ribbons = [
      makeRibbon(s, u, 0, crossing),
      makeRibbon(s, u, 1, crossing),
      makeRibbon(s, u, 2, crossing),
    ];
    for (let j = 0; j < sky.length; j++)
      sky[j] = curtainLight(s, (j + 0.5) / height, ribbons);
    const summit = Math.max(
      0,
      0.126 - 0.57 * Math.abs(u - 0.243),
      0.101 - 0.45 * Math.abs(u - 0.354),
      0.079 - 0.42 * Math.abs(u - 0.82),
    );
    const tooth = 0.008 * Math.sin(55 * u + 0.8 * Math.sin(u * 39));
    const shoreHill = shore - 0.027 - summit - 0.013 * Math.cos(u * 17) - tooth;
    const firCount = Math.max(22, Math.round(grid.cols * 0.36));
    const crownIndex = Math.floor(u * firCount);
    const branch = 1 - Math.abs(((u * firCount) % 1) * 2 - 1);
    const stand = Math.max(0, Math.sin(u * 20 + 0.3) + 0.6 * Math.cos(u * 33));
    const crownHeight =
      0.006 + (0.021 + 0.02 * hash(crownIndex, 3, seed)) * Math.min(1, stand);
    const crownTop = shore - 0.008 - branch * crownHeight;
    for (let iy = 0; iy < height; iy++) {
      const v = (iy + 0.5) / height;
      let background: number;
      let material: number;
      if (v >= shore) {
        material = 3;
        background = waterReflection(s, u, v, lake[iy], sky, height);
        const mirrorHeight =
          (shore - crownTop) *
          (0.66 + 0.16 * Math.sin(v * 380 + u * 19 - s.time * 0.8));
        if (stand > 0.16 && v - shore < mirrorHeight)
          background = mix(background, 0x081723, 0.6);
      } else if (v >= crownTop && stand > 0.16) {
        material = 2;
        background = 0x081723;
      } else if (v >= shoreHill) {
        material = 1;
        const drop = v - shoreHill;
        const ridge = Math.sin(51 * u + drop * 45 + 1.4 * Math.cos(u * 21));
        const gutter = Math.sin(95 * u - drop * 66 + 1.2 * Math.sin(41 * u));
        const snow =
          Math.exp(-drop / 0.029) *
          clamp(
            0.34 + 0.52 * ridge + 0.2 * gutter + 0.29 * (u < 0.243 ? 1 : 0),
          );
        background = mix(
          mix(0x24374a, 0x102233, clamp(drop / 0.07)),
          colors[2],
          snow * 0.79,
        );
      } else {
        material = 0;
        const distance = Math.abs(v - (shoreHill - 0.024));
        const farHem =
          Math.exp(-distance / 0.008) * (0.2 + 0.16 * Math.cos(u * 15) ** 2);
        const navy = skyTone[iy];
        background = addLight(addLight(navy, colors[1], farHem), sky[iy]);
      }
      if (v >= bank) {
        const distance = (v - bank) * worldHeight;
        const drift = Math.sin(
          wx * 0.33 + distance * 1.3 + 1.4 * Math.cos(wx * 0.074),
        );
        background = mix(
          0x172b41,
          colors[2],
          0.23 + 0.42 * Math.exp(-distance / 1.3) + 0.08 * drift,
        );
        material = 4;
      }
      if (v > 0.4)
        for (const tree of nearTrees) {
          const depth = 1 + (v * worldHeight - tree.y) / tree.size;
          if (depth < 0 || depth > 1) continue;
          const side = wx - tree.x - tree.wind * (1 - depth) ** 2;
          const radial = Math.abs(side);
          const tier = depth * 7.3 - 0.07 * Math.sin(side * 0.94);
          const frac = tier - Math.floor(tier);
          const limb =
            tree.size *
            tree.spread *
            (0.03 + depth * 0.97) *
            (0.38 + 0.62 * frac);
          if (radial > limb && radial > 0.48) continue;
          const needles = 0.5 + 0.5 * Math.cos(wx * 3.7 + depth * 25);
          const rime =
            clamp((radial / Math.max(limb, 0.3) - 0.42) * 1.55) *
            (0.53 + 0.47 * needles);
          const snowCap =
            (frac < 0.26 ? 0.21 : 0) + 0.71 * rime * (side < 0 ? 1 : 0.57);
          background = mix(pine, snow, snowCap);
          material = 5;
        }
      const k = (iy * width + ix) * 4;
      pixels[k] = background >> 16;
      pixels[k + 1] = background >> 8;
      pixels[k + 2] = background;
      pixels[k + 3] = material;
    }
  }

  grid.each((_x, _y, i, j) => {
    const ix = Math.floor(((i + 0.5) * width) / grid.cols);
    const iy = Math.floor(((j + 0.5) * height) / grid.rows);
    const k = (iy * width + ix) * 4,
      n = hash(i, j, seed);
    const green = pixels[k + 1],
      background = rgb(pixels[k], green, pixels[k + 2]);
    const material = pixels[k + 3];
    if (material === 4 || material === 5) {
      const bright = clamp((green - 20) / 150);
      if (n < 0.23 + bright * 0.73)
        grid.cell(
          i,
          j,
          material === 4 ? mark("._-=", n) : mark(".,vV/\\", n),
          light(
            mix(background, snow, 0.32 + 0.33 * bright),
            0.59 + 0.43 * bright,
          ),
        );
    } else if (material === 2) grid.cell(i, j, mark("vAV#", n), 0x25424d);
    else if (material === 1) {
      const peak = green > 64;
      if (peak || n > 0.58)
        grid.cell(
          i,
          j,
          peak ? (n > 0.5 ? "/" : "-") : ".",
          light(
            mix(background, colors[2], peak ? 0.38 : 0.15),
            0.72 + n * 0.18,
          ),
        );
    } else if (material === 3) {
      const ripple =
        0.5 +
        0.5 *
          Math.sin(
            j * 0.85 + i * 0.055 + 0.9 * Math.sin(i * 0.065) - s.time * 0.62,
          );
      const prominence = clamp(green / 135);
      if (n < 0.23 + prominence * 0.41 + ripple * 0.2) {
        const texture = mark(
          "._-~=1",
          clamp(n * 0.27 + ripple * 0.25 + prominence * 0.44),
        );
        grid.cell(
          i,
          j,
          texture,
          light(mix(background, colors[2], 0.49), 0.71 + 0.28 * ripple),
        );
      }
    } else if (n > 0.985) grid.cell(i, j, n > 0.996 ? "+" : ".", colors[4]);
    else if (green > 56) {
      const pillar =
        0.5 +
        0.5 *
          Math.sin(i * 0.55 + j * 0.053 + Math.sin(i * 0.14 + s.time * 0.28));
      const intensity = clamp((green - 45) / 135);
      if (n < 0.16 + intensity * 0.48 + pillar * 0.24) {
        grid.cell(
          i,
          j,
          mark(".:i1|!", 0.24 * n + 0.39 * pillar + green / 630),
          light(
            mix(background, colors[4], 0.4),
            0.62 + 0.3 * pillar + 0.16 * n,
          ),
        );
      }
    } else if (n > 0.84)
      grid.cell(
        i,
        j,
        ".",
        light(mix(background, colors[4], 0.54), 0.25 + 0.16 * n),
      );
  });
  shorelineShelter(s, shore);
  for (let k = 0; k < pixels.length; k += 4) {
    const material = pixels[k + 3];
    const opacity = material === 2 ? 0.83 : material === 3 ? 0.6 : 0.65;
    pixels[k] = 5 + (pixels[k] - 5) * opacity;
    pixels[k + 1] = 12 + (pixels[k + 1] - 12) * opacity;
    pixels[k + 2] = 24 + (pixels[k + 2] - 24) * opacity;
  }
}
