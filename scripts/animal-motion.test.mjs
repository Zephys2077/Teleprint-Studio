import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

let server, Grid, presets;
const studies = {};
const moments = {
  capybara: 7.6,
  jellyfish: 10,
  koi: 14,
  moth: 8.2,
  knight: 7.8,
  whale: 11,
  heron: 9.8,
  nautilus: 12.95,
};

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  ({ Grid } = await server.ssrLoadModule("/src/art/grid.ts"));
  ({ presets } = await server.ssrLoadModule("/src/art/presets.ts"));
  for (const id of Object.keys(moments))
    studies[id] = await server.ssrLoadModule("/src/art/scenes/" + id + ".ts");
});
after(() => server?.close());

function scene(id, time, seed = 8) {
  const preset = presets.find((p) => p.id === id);
  return {
    grid: new Grid(400, 500, preset.columns, 108),
    time,
    seed,
    id,
    sound: 0,
    colors: preset.palettes[0].colors.map((hex) =>
      Number.parseInt(hex.slice(1), 16),
    ),
    value: Object.fromEntries(preset.controls.map((c) => [c.key, c.default])),
  };
}

test("the next swim position stays ahead of both koi noses, including at the speed limits", () => {
  const { koiSpine, koiOrbit, koiWakeCue, koiPadSignal } = studies.koi;
  const s = scene("koi", 0);
  for (const speed of [12, 55, 110]) {
    s.value.speed = speed;
    for (const fish of [0, 1])
      for (let t = 0; t < 25; t += 0.17) {
        const orbit = koiOrbit(s, fish, t);
        const head = koiSpine(s, orbit, 0, fish);
        const collar = koiSpine(s, orbit, 0.03, fish);
        const future = koiSpine(s, koiOrbit(s, fish, t + 1 / 60), 0, fish);
        assert.ok(
          (head.x - collar.x) * (future.x - head.x) +
            (head.y - collar.y) * (future.y - head.y) >
            0,
        );
      }
    const [at, period] = koiWakeCue(s.value, s.seed);
    assert.ok(at > 0 && at < period);
    for (const lap of [0, 1, 3]) {
      const event = at + lap * period;
      assert.ok(koiPadSignal(s.value, s.seed, event - 1 / 60) < 0);
      assert.ok(koiPadSignal(s.value, s.seed, event + 1 / 60) > 0);
    }
    const a = koiSpine(s, koiOrbit(s, 0, at), 0.93, 0);
    const b = koiSpine(s, koiOrbit(s, 0, at + period), 0.93, 0);
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-6);
  }
  assert.equal(koiWakeCue({ ...s.value, wake: 0 }, s.seed), null);
});

test("jelly thrust changes the contraction while leaving its travel axis fixed", () => {
  const s = scene("jellyfish", 10);
  const small = studies.jellyfish.bellPose({
    ...s,
    value: { ...s.value, thrust: 15 },
  });
  const strong = studies.jellyfish.bellPose({
    ...s,
    value: { ...s.value, thrust: 100 },
  });
  assert.ok(Math.hypot(small.x - strong.x, small.y - strong.y) < 0.001);
  assert.ok(strong.radius < small.radius - 1);
  assert.ok(strong.height > small.height + 1);
});

test("seeking the eight animal gestures reproduces the same cells", () => {
  for (const [id, time] of Object.entries(moments)) {
    const render =
      studies[id][
        Object.keys(studies[id]).find((key) => key.startsWith("render"))
      ];
    const at = (t) => {
      const s = scene(id, t);
      render(s);
      return s.grid.data;
    };
    const original = at(time);
    assert.notDeepEqual(at(time + 1), original, id);
    assert.deepEqual(at(time), original, id);
  }
});
