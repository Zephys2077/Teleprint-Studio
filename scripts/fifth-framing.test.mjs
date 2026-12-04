import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

test("the opening marks follow the painted subject in every Fifth Look panel", async (t) => {
  const server = await createServer({
    mode: "test",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  t.after(() => server.close());
  const { scenePaintings, platePanels } = await server.ssrLoadModule("/src/art/plates/fifth/framing.ts");
  const { firstStrokes, hatchDirection } = await server.ssrLoadModule("/src/art/secondLookFormation.ts");
  const { fifthLookFormation } = await server.ssrLoadModule("/src/art/fifthLookFormation.ts");
  for (const [id, painting] of Object.entries(scenePaintings)) {
    for (const aspect of [9 / 16, 1, 16 / 9, 3.24]) {
      const cols = 136, rows = Math.max(8, Math.round(cols / (2 * aspect)));
      const scene = { id, grid: { cols, rows, dx: aspect / cols, dy: 1 / rows } };
      const width = 2 * cols, height = 2 * rows;
      const contour = firstStrokes(scene), hatch = hatchDirection(scene);
      for (const { source, destination } of platePanels(painting, width, height, aspect)) {
        for (const [fx, fy] of [[.25, .73], [.56, .3], [.81, .6]]) {
          const u = (destination[0] + fx * destination[2]) / width;
          const v = (destination[1] + fy * destination[3]) / height;
          const px = (source[0] + fx * source[2]) / 960;
          const py = (source[1] + fy * source[3]) / 540;
          assert.ok(Math.abs(contour(0, 0, u, v) - fifthLookFormation[id].contour(px, py)) < 1e-8, id + " contour at " + aspect);
          assert.ok(Math.abs(hatch(0, 0, u, v) - fifthLookFormation[id].hatch(px, py)) < 1e-8, id + " hatch at " + aspect);
        }
      }
    }
  }
});
