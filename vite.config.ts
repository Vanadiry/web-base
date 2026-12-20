import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  plugins: [
    {
      name: "web-base-demo-reload",
      configureServer(server) {
        server.watcher.add(server.config.root + "/dist");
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
    // 开发模式下不要忽略 dist，否则 Vite watcher 看不到监听构建的产物变化
    emptyOutDir: mode === "production",
    lib: {
      entry: "src/index.ts",
      formats: ["es"],
      fileName: "index"
    }
  }
}));
