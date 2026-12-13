import { BASE_URL } from "../../shared/agent-manifest.js";

const localHosts = new Set(["localhost", "127.0.0.1"]);

function ownDeploymentUrl(): string | undefined {
  const host = process.env.VERCEL_URL;
  return host ? `https://${host}` : undefined;
}

/**
 * Base URL for the public API the MCP tools call and link to.
 * The env override wins. On Vercel, trust only Vercel's env: production uses the public
 * alias (shared CDN cache), previews call their own deployment. Locally, use the request's
 * localhost origin. Anything else falls back to production.
 */
export function resolveApiBase(request?: Request): string {
  const override = process.env.WIND_CALENDAR_API_BASE;
  if (override) return override.replace(/\/+$/, "");
  if (process.env.VERCEL_ENV === "production") return BASE_URL;

  const deployment = ownDeploymentUrl();
  if (deployment) return deployment;

  const origin = request ? new URL(request.url) : undefined;
  return origin && localHosts.has(origin.hostname) ? origin.origin : BASE_URL;
}

/** Headers for the API call; the preview protection bypass goes only to this deployment. */
export function apiHeaders(base: string): Record<string, string> {
  const headers: Record<string, string> = { accept: "application/json" };
  const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  if (bypass && base === ownDeploymentUrl()) headers["x-vercel-protection-bypass"] = bypass;
  return headers;
}
