import { fileURLToPath } from "node:url";
import { defineConfig } from "nitro";
import { withSentryConfig } from "@sentry/nitro";
import { getAgentAssets } from "./vite-plugins/agent-asset-content.ts";

const canUploadSourceMaps = Boolean(
  process.env.SENTRY_AUTH_TOKEN && process.env.SENTRY_ORG && process.env.SENTRY_PROJECT,
);

const agentCors = { "access-control-allow-origin": "*" };

const config = defineConfig({
  serverDir: "./server",
  preset: "vercel",
  modules: [
    (nitro) => {
      const renderer = nitro.options.renderer;
      if (!renderer?.handler) throw new Error("Nitro could not resolve the SPA renderer");

      // Keep Nitro's environment-specific renderer and the template Vite transforms.
      nitro.options.virtual["#wind-calendar/index-renderer"] ??=
        `export { default } from ${JSON.stringify(renderer.handler)};`;
      renderer.handler = fileURLToPath(new URL("./server/render-page.ts", import.meta.url));
    },
  ],
  routeRules: {
    "/api/**": {
      cors: true,
    },
    "/llms-full.txt": { headers: { ...agentCors, "content-type": "text/plain; charset=utf-8" } },
    "/openapi.json": { headers: agentCors },
    "/.well-known/agent-skills/**": { headers: agentCors },
    // Apply asset MIME types once the files are present, so missing files keep the 404 MIME type.
    ...Object.fromEntries(
      getAgentAssets().map(({ path, contentType }) => [
        `/${path}`,
        { headers: { ...agentCors, "content-type": contentType } },
      ]),
    ),
    "/mcp": {
      cors: true,
    },
  },
});

export default withSentryConfig(config, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  release:
    process.env.SENTRY_RELEASE || process.env.VERCEL_GIT_COMMIT_SHA
      ? { name: process.env.SENTRY_RELEASE || process.env.VERCEL_GIT_COMMIT_SHA }
      : undefined,
  telemetry: false,
  errorHandler: (error) => {
    throw error;
  },
  sourcemaps: { disable: !canUploadSourceMaps },
});
