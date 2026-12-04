import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

test("authored gestures follow their physical landmarks", async (t) => {
  const server = await createServer({
    mode: "test",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  t.after(() => server.close());
  const { Grid } = await server.ssrLoadModule("/src/art/grid.ts");
  const { getPreset } = await server.ssrLoadModule("/src/art/presets.ts");
  const scene = (id, time, overrides = {}) => {
    const preset = getPreset(id);
    return {
      id,
      time,
      seed: 8,
      palette: 0,
      sound: 0,
      colors: preset.palettes[0].colors.map((color) =>
        Number.parseInt(color.slice(1), 16),
      ),
      value: {
        ...Object.fromEntries(
          preset.controls.map((control) => [control.key, control.default]),
        ),
        ...overrides,
      },
      grid: new Grid(540, 540, preset.columns),
    };
  };
  const ink = (s, x, y) => {
    const i = Math.floor((x - s.grid.left) / s.grid.dx);
    const j = Math.floor((y - s.grid.top) / s.grid.dy);
    const offset = (j * s.grid.cols + i) * 4;
    return s.grid.data.slice(offset, offset + 4);
  };
  await t.test("lantern light climbs the gatehouse in sequence", async () => {
    const { traceRamparts } = await server.ssrLoadModule(
      "/src/art/scenes/castle.ts",
    );
    const lights = (time) => {
      const s = scene("castle", time);
      traceRamparts(s);
      return [ink(s, 50.4, 70)[0], ink(s, 47.7, 63.2)[0]];
    };
    const before = lights(6),
      downstairs = lights(11.95),
      upstairs = lights(13.8);
    assert(downstairs[0] > before[0] + 70);
    assert(downstairs[0] > downstairs[1] + 60);
    assert(upstairs[1] > upstairs[0] + 60);
    assert.deepEqual(lights(11.95 + 20), downstairs);
  });
  await t.test(
    "stationary wheel keeps the maker’s blossom in view",
    async () => {
      const { throwPorcelain } = await server.ssrLoadModule(
        "/src/art/scenes/kiln.ts",
      );
      const paintedCells = (time, wheel) => {
        const s = scene("kiln", time, { wheel, fire: 0 });
        throwPorcelain(s);
        const cells = [];
        s.grid.region(20, 35, 80, 75, (_x, _y, i, j) => {
          const glyph = s.grid.data[(j * s.grid.cols + i) * 4 + 3];
          if (glyph === 42) cells.push([i, j]);
        });
        return cells;
      };
      const held = paintedCells(2, 0);
      assert(held.length > 0);
      assert.deepEqual(paintedCells(16, 0), held);
      assert.deepEqual(paintedCells(8.8, 46), held);
      assert.notDeepEqual(paintedCells(14.5, 46), held);
    },
  );
  await t.test(
    "daylight extinguishes and emerges on the opposite limb",
    async () => {
      const { contactPhase, renderEclipse } = await server.ssrLoadModule(
        "/src/art/scenes/eclipse.ts",
      );
      const ingress = contactPhase(scene("eclipse", 6));
      const covered = contactPhase(scene("eclipse", 8.8));
      const egress = contactPhase(scene("eclipse", 11.6));
      assert(ingress.opening > 0.5 && egress.opening > 0.5);
      assert.equal(covered.opening, 0);
      assert(Math.abs(Math.abs(ingress.angle - egress.angle) - Math.PI) < 1e-9);
      assert(Math.abs(ingress.offset - egress.offset) < 1e-9);
      for (const coverage of [35, 95]) {
        for (const bead of [-180, -42, 90, 180]) {
          const lightAlongTrack = (time) => {
            const s = scene("eclipse", time, { coverage, bead });
            s.grid = new Grid(540, 540, 180);
            renderEclipse(s);
            let weight = 0;
            s.grid.region(24, 22, 68, 66, (x, y, i, j) => {
              const dx = x - 46,
                dy = y - 44;
              if (Math.hypot(dx, dy) >= 21.8) return;
              const at = (j * s.grid.cols + i) * 4;
              if (s.grid.data[at + 3] <= 32) return;
              const a = (bead * Math.PI) / 180;
              weight += (dx * Math.cos(a) + dy * Math.sin(a)) * s.grid.data[at];
            });
            return weight;
          };
          assert(lightAlongTrack(4) < -1000);
          assert.equal(lightAlongTrack(8.8), 0);
          assert(lightAlongTrack(13.6) > 1000);
        }
      }
    },
  );
});
