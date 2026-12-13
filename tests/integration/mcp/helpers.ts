import { afterEach, beforeEach, expect, vi } from "vitest";
import { mcpHandler } from "../../../server/mcp/server";

type ToolResult = {
  isError?: boolean;
  content: { type: string; text: string }[];
  structuredContent?: Record<string, any>;
};

export async function callTool(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  const response = await mcpHandler(
    new Request("http://localhost:5173/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
    }),
  );
  const body = await response.text();
  const data = body.split("\n").find((line) => line.startsWith("data: "));
  const message = JSON.parse(data ? data.slice(6) : body);
  expect(message.error).toBeUndefined();
  return message.result;
}

export const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { headers: { "content-type": "application/json" }, ...init });

export const hour = (time: string) => ({
  time,
  windSpeed: 19,
  windGusts: 24,
  windDirection: "W",
  windDirectionDeg: 270,
  waveHeight: null,
  wavePeriod: null,
  waveDirection: null,
  swellHeight: null,
  swellPeriod: null,
});

export const forecast = (sessions: unknown[]) => ({
  meta: {
    location: "herzliya",
    locations: ["herzliya"],
    model: "om_icon",
    dataSource: "openmeteo",
    dataSources: { herzliya: "openmeteo" },
    generatedAt: "2026-10-23T06:00:00.000Z",
  },
  sessions,
});

export const session = {
  location: { id: "herzliya", label: "Herzliya" },
  start: "2026-10-24T22:00:00.000Z",
  end: "2026-10-24T23:00:00.000Z",
  matchType: "wind",
  wind: { min: 19, max: 19, gustMax: 24, direction: "W" },
  wave: { avgHeight: 0, avgPeriod: 0, direction: "" },
  swell: { avgHeight: 0, avgPeriod: 0 },
  hourly: [hour("2026-10-24T22:00:00.000Z"), hour("2026-10-24T23:00:00.000Z")],
};

export function mockFetch(response: () => Response | Promise<Response>) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async () => response());
}

/** Pins the API base to the request origin and restores mocks after each test. */
export function useMcpTestEnv() {
  beforeEach(() => {
    vi.stubEnv("WIND_CALENDAR_API_BASE", "");
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("VERCEL_URL", "");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });
}
