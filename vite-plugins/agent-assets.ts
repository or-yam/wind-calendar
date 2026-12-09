import type { Plugin } from "vite";

export interface Asset {
  path: string;
  contentType: string;
  body: string | Buffer;
}

export const agentAssets = (getAssets: () => Asset[]): Plugin => ({
  name: "agent-assets",
  enforce: "pre",
  generateBundle() {
    if (this.environment.name !== "client") return;

    for (const { path, body } of getAssets()) {
      this.emitFile({ type: "asset", fileName: path, source: body });
    }
  },
  configureServer(server) {
    const paths = new Set(getAssets().map(({ path }) => `/${path}`));
    server.middlewares.use((req, res, next) => {
      if (req.method !== "GET" && req.method !== "HEAD") return next();

      const pathname = req.url?.split("?", 1)[0] ?? "";
      if (!paths.has(pathname)) return next();
      // Regenerate per request so skill edits show without a restart.
      const asset = getAssets().find(({ path }) => `/${path}` === pathname);
      if (!asset) return next();

      res.setHeader("Content-Type", asset.contentType);
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.end(req.method === "HEAD" ? undefined : asset.body);
    });
  },
});
