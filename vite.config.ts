import path from "node:path";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  plugins: [
    {
      name: "web-base-demo-reload",
      configureServer(server) {
        server.watcher.add(path.resolve("dist"));
        const reload = (file: string) => {
          if (/[\\/]dist[\\/](index\.js|style\.css)$/.test(file)) {
            server.ws.send({ type: "full-reload" });
          }
        };
        server.watcher.on("change", reload);
        server.watcher.on("add", reload);
      }
    }
  ],
  build: {
    outDir: "dist",
    emptyOutDir: mode !== "watch",
    lib: {
      entry: "src/index.ts",
      formats: ["es"],
      fileName: "index"
    }
  }
}));
