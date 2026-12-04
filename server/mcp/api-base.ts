import { BASE_URL } from "../../shared/agent-manifest.js";

const productionHost = new URL(BASE_URL).hostname;

function isOwnHost(hostname: string): boolean {
  return (
    hostname === productionHost ||
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    (hostname.startsWith("wind-calendar-") && hostname.endsWith(".vercel.app"))
  );
}

/**
 * Base URL for the public API the MCP tools call and link to.
 * `WIND_CALENDAR_API_BASE` wins; otherwise the deployment calls itself (so previews and
 * local dev test their own API), and unrecognised hosts fall back to production.
 */
export function resolveApiBase(request?: Request): string {
  const override = process.env.WIND_CALENDAR_API_BASE;
  if (override) return override.replace(/\/+$/, "");
  if (!request) return BASE_URL;

  const url = new URL(request.url);
  return isOwnHost(url.hostname) ? url.origin : BASE_URL;
}

/** Headers for calling our own deployment, including Vercel's protection bypass on previews. */
export function apiHeaders(base: string): Record<string, string> {
  const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  const headers: Record<string, string> = { accept: "application/json" };
  if (bypass && base !== BASE_URL) headers["x-vercel-protection-bypass"] = bypass;
  return headers;
}
