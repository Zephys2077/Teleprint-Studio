import { defineConfig } from "vite";
import { readFile } from "node:fs/promises";
import { formatListing } from "./src/art/formatListing.mjs";

export default defineConfig({
  plugins: [
    {
      name: "drawing-listings",
      enforce: "pre",
      async load(id) {
        const [file, query] = id.split("?");
        if (!new URLSearchParams(query).has("drawing")) return;
        this.addWatchFile(file);
        const source = await readFile(file, "utf8");
        const listing = await formatListing(
          source,
          file.endsWith(".glsl") ? "GLSL" : "TypeScript",
        );
        return "export default " + JSON.stringify(listing);
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules[/\\](?:react|react-dom|scheduler)[/\\]/.test(id))
            return "react";
        },
      },
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    watch: { ignored: ["**/.studio/**", "**/output/**"] },
    proxy: { "/api": "http://127.0.0.1:4178" },
  },
});
