import type { Asset } from "./agent-assets.ts";

export const getAgentAssets = (): Asset[] => [
  { path: "llms.txt", contentType: "text/plain; charset=utf-8", body: "placeholder" },
  { path: ".well-known/agent-skills/index.json", contentType: "application/json", body: "{}" },
];
